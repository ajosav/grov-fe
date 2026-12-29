import type {
  AssistantSessionSnapshot,
  AssistantSocketTicket,
  AssistantStreamEvent,
} from '@pikazz/models';

type Submission =
  | {type: 'turn.submit'; clientMessageId: string; text: string}
  | {type: 'ui.action'; clientMessageId: string; actionId: string};
export interface AssistantFrame {
  type: string;
  seq?: number;
  eventId?: string;
  turnId?: string;
  data: Record<string, unknown>;
}

const STREAM_EVENTS = new Set<string>([
  'assistant.message',
  'ui.render',
  'ui.actions',
  'turn.activity',
  'turn.progress',
  'turn.done',
] satisfies AssistantStreamEvent['type'][]);

/**
 * A turn event typed by the server's contract (`AssistantStreamEvent`, generated from the
 * backend schema), so callers narrow on `type` instead of checking payloads by hand. Session
 * control frames (ack, ready, resync, errors) return undefined.
 */
export function streamEvent(frame: AssistantFrame): AssistantStreamEvent | undefined {
  return STREAM_EVENTS.has(frame.type)
    ? ({type: frame.type, data: frame.data} as AssistantStreamEvent)
    : undefined;
}

interface Transport {
  createAssistantSession(): Promise<AssistantSessionSnapshot>;
  assistantTicket(id: string): Promise<AssistantSocketTicket>;
  assistantSession(id: string): Promise<AssistantSessionSnapshot>;
}

interface Listeners {
  frame(frame: AssistantFrame): void;
  snapshot(snapshot: AssistantSessionSnapshot): void;
  error(message: string): void;
}

const BACKOFF = [500, 1000, 2000, 4000, 8000] as const;
/** Close reason the gateway sends when the login behind the ticket expires; a fresh ticket fixes it. */
const AUTH_EXPIRED = 'Authorization expired';
/** Event ids kept for de-duplicating acks; older ones are already below the replay cursor. */
const SEEN_LIMIT = 200;

/** A 4xx from the session API won't succeed on retry (except timeouts and rate limits). */
function permanent(error: unknown): boolean {
  const status =
    typeof error === 'object' && error !== null && 'status' in error ? error.status : undefined;
  return (
    typeof status === 'number' && status >= 400 && status < 500 && status !== 408 && status !== 429
  );
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseFrame(raw: unknown): AssistantFrame | undefined {
  if (typeof raw !== 'string') return;
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return;
  }
  if (!record(value) || typeof value.type !== 'string') return;
  return {
    type: value.type,
    seq: typeof value.seq === 'number' ? value.seq : undefined,
    eventId: typeof value.eventId === 'string' ? value.eventId : undefined,
    turnId: typeof value.turnId === 'string' ? value.turnId : undefined,
    data: record(value.data) ? value.data : {},
  };
}

export function assistantSocketUrl(apiBaseUrl: string, override: string): string {
  const url = new URL(override || apiBaseUrl);
  if (url.protocol === 'http:') url.protocol = 'ws:';
  if (url.protocol === 'https:') url.protocol = 'wss:';
  if (!override || url.pathname === '/') url.pathname = '/ai/ws';
  return url.toString();
}

export class AssistantSocket {
  private session?: string;
  private lastSeq?: number;
  private socket?: WebSocket;
  private timer?: ReturnType<typeof setTimeout>;
  private reconnects = 0;
  private ready = false;
  private connecting = false;
  private disposed = false;
  private stopped = false;
  private scheduleRetry = false;
  private readonly pending = new Map<string, Submission>();
  private readonly seen = new Set<string>();

  constructor(
    private readonly url: string,
    private readonly transport: Transport,
    private readonly listeners: Listeners,
    private readonly Socket: typeof WebSocket = WebSocket
  ) {}

  submit(text: string, id: string = crypto.randomUUID()) {
    this.enqueue({type: 'turn.submit', text, clientMessageId: id});
    return id;
  }

  action(actionId: string, id: string = crypto.randomUUID()) {
    this.enqueue({type: 'ui.action', actionId, clientMessageId: id});
    return id;
  }

  cancel(turnId: string) {
    if (this.ready) this.send({type: 'turn.cancel', turnId});
  }

  dispose() {
    this.disposed = true;
    clearTimeout(this.timer);
    this.socket?.close();
    this.pending.clear();
  }

  private enqueue(frame: Submission) {
    if (this.stopped) {
      this.listeners.error('Start a new conversation to reconnect.');
      return;
    }
    this.pending.set(frame.clientMessageId, frame);
    if (this.ready) this.send(frame);
    else if (!this.timer) void this.connect();
  }

  private async connect() {
    if (this.disposed || this.stopped || this.connecting || this.socket) return;
    this.connecting = true;
    try {
      if (!this.session) {
        const snapshot = await this.transport.createAssistantSession();
        this.session = snapshot.sessionId;
      }
      if (this.disposed) return;
      const {ticket} = await this.transport.assistantTicket(this.session);
      if (this.disposed) return;
      const socket = new this.Socket(this.url, ['assistant.v1', `ticket.${ticket}`]);
      this.socket = socket;
      socket.addEventListener('open', () => this.send({type: 'session.resume', seq: this.lastSeq}));
      socket.addEventListener('message', event => {
        const frame = parseFrame(event.data);
        if (frame && !this.disposed) this.receive(frame);
      });
      socket.addEventListener('close', event => {
        this.socket = undefined;
        this.ready = false;
        if (this.disposed || this.stopped || this.connecting) return;
        const policy = event.code === 1008 && event.reason !== AUTH_EXPIRED;
        if (policy || event.code === 1009) {
          this.fail('The assistant connection ended. Start a new conversation to reconnect.');
          return;
        }
        this.retry();
      });
    } catch (error) {
      if (permanent(error)) this.fail('Couldn’t connect to the assistant.');
      else this.scheduleRetry = true;
    } finally {
      this.connecting = false;
      if (this.scheduleRetry) {
        this.scheduleRetry = false;
        this.retry();
      }
    }
  }

  private receive(frame: AssistantFrame) {
    if (frame.type === 'session.resync') {
      void this.resync();
      return;
    }
    if (frame.type === 'session.ready') {
      this.ready = true;
      this.reconnects = 0;
      if (frame.seq !== undefined) this.lastSeq = Math.max(this.lastSeq ?? 0, frame.seq);
      for (const item of this.pending.values()) this.send(item);
      return;
    }
    if (frame.type === 'session.ended') {
      this.fail('This conversation has ended. Start a new conversation to continue.');
      return;
    }
    const id = frame.data.clientMessageId;
    if ((frame.type === 'turn.ack' || frame.type === 'turn.error') && typeof id === 'string') {
      this.pending.delete(id);
    }
    if (frame.seq !== undefined) {
      if (frame.eventId && this.seen.has(frame.eventId)) return;
      if (frame.seq <= (this.lastSeq ?? -1) && frame.type !== 'turn.ack') return;
      this.lastSeq = Math.max(this.lastSeq ?? 0, frame.seq);
      if (frame.eventId) this.remember(frame.eventId);
    }
    this.listeners.frame(frame);
  }

  private async resync() {
    if (!this.session || this.connecting) return;
    this.connecting = true;
    try {
      const snapshot = await this.transport.assistantSession(this.session);
      if (this.disposed) return;
      this.lastSeq = snapshot.seq;
      if (snapshot.latestTurn) this.pending.delete(snapshot.latestTurn.clientMessageId);
      this.listeners.snapshot(snapshot);
    } catch {
      this.fail('Couldn’t recover this conversation. Start a new conversation to continue.');
    } finally {
      this.connecting = false;
      if (!this.socket && !this.disposed && !this.stopped) this.retry();
    }
  }

  private remember(eventId: string) {
    this.seen.add(eventId);
    if (this.seen.size <= SEEN_LIMIT) return;
    const oldest = this.seen.values().next().value;
    if (oldest !== undefined) this.seen.delete(oldest);
  }

  private send(frame: object) {
    if (this.socket?.readyState === 1) this.socket.send(JSON.stringify(frame));
  }

  private fail(message: string) {
    this.stopped = true;
    this.pending.clear();
    this.listeners.error(message);
  }

  private retry() {
    clearTimeout(this.timer);
    const wait = BACKOFF[Math.min(this.reconnects, BACKOFF.length - 1)] ?? 8000;
    this.reconnects++;
    this.timer = setTimeout(
      () => {
        this.timer = undefined;
        void this.connect();
      },
      wait - Math.random() * wait * 0.2
    );
  }
}
