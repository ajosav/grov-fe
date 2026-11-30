import {type AssistantFrame, AssistantSocket, assistantSocketUrl, streamEvent} from './socket';

class FakeSocket extends EventTarget {
  static instances: FakeSocket[] = [];
  readonly sent: Record<string, unknown>[] = [];
  readyState = 0;

  constructor(
    readonly url: string,
    readonly protocols: string[]
  ) {
    super();
    FakeSocket.instances.push(this);
  }

  open() {
    this.readyState = 1;
    this.dispatchEvent(new Event('open'));
  }

  send(data: string) {
    this.sent.push(JSON.parse(data) as Record<string, unknown>);
  }

  frame(data: object) {
    this.dispatchEvent(new MessageEvent('message', {data: JSON.stringify(data)}));
  }

  close(code = 1000, reason = '') {
    this.readyState = 3;
    this.dispatchEvent(new CloseEvent('close', {code, reason}));
  }
}

const snapshot = {sessionId: 'session', seq: 6, latestTurn: null};
const Socket = FakeSocket as unknown as typeof WebSocket;

function fixture() {
  FakeSocket.instances = [];
  const listeners = {
    frame: vi.fn<(value: AssistantFrame) => void>(),
    snapshot: vi.fn(),
    error: vi.fn(),
  };
  const transport = {
    createAssistantSession: vi.fn().mockResolvedValue(snapshot),
    assistantTicket: vi
      .fn()
      .mockResolvedValueOnce({ticket: 'first', expiresInMs: 1000})
      .mockResolvedValueOnce({ticket: 'second', expiresInMs: 1000}),
    assistantSession: vi.fn().mockResolvedValue(snapshot),
  };
  return {
    listeners,
    transport,
    socket: new AssistantSocket('wss://example.test/ai/ws', transport, listeners, Socket),
    get: (index = 0) => {
      const result = FakeSocket.instances[index];
      if (!result) throw new Error('Socket not created');
      return result;
    },
  };
}

describe('AssistantSocket', () => {
  afterEach(() => vi.useRealTimers());

  it('creates a session lazily and submits after resuming', async () => {
    const {socket, get, transport} = fixture();
    expect(transport.createAssistantSession).not.toHaveBeenCalled();
    socket.submit('Restock?', 'question');
    await vi.waitFor(() => expect(FakeSocket.instances).toHaveLength(1));
    const ws = get();
    ws.open();
    expect(ws.protocols).toEqual(['assistant.v1', 'ticket.first']);
    expect(ws.sent).toEqual([{type: 'session.resume'}]);
    ws.frame({type: 'session.ready', seq: 0});
    expect(ws.sent[1]).toEqual({
      type: 'turn.submit',
      text: 'Restock?',
      clientMessageId: 'question',
    });
    socket.dispose();
  });

  it('reconnects with a fresh ticket, replays the cursor and ignores duplicates', async () => {
    vi.useFakeTimers();
    const {socket, get, listeners} = fixture();
    socket.submit('Restock?', 'question');
    await vi.advanceTimersByTimeAsync(0);
    const first = get();
    first.open();
    first.frame({type: 'session.ready', seq: 0});
    const ack = {
      type: 'turn.ack',
      seq: 1,
      eventId: '1',
      turnId: 'turn',
      data: {clientMessageId: 'question'},
    };
    first.frame(ack);
    first.close(1011);
    await vi.advanceTimersByTimeAsync(500);
    const second = get(1);
    expect(second.protocols).toEqual(['assistant.v1', 'ticket.second']);
    second.open();
    expect(second.sent).toEqual([{type: 'session.resume', seq: 1}]);
    second.frame(ack);
    second.frame({
      type: 'assistant.message',
      seq: 2,
      eventId: '2',
      turnId: 'turn',
      data: {text: 'Check your stock.'},
    });
    second.frame({type: 'session.ready', seq: 2});
    expect(second.sent).toHaveLength(1);
    expect(listeners.frame).toHaveBeenCalledTimes(2);
    socket.cancel('turn');
    expect(second.sent[1]).toEqual({type: 'turn.cancel', turnId: 'turn'});
    socket.dispose();
  });

  it('does not retry a policy violation', async () => {
    vi.useFakeTimers();
    const {socket, get, listeners} = fixture();
    socket.submit('Restock?');
    await vi.advanceTimersByTimeAsync(0);
    get().close(1008);
    await vi.advanceTimersByTimeAsync(20_000);
    expect(FakeSocket.instances).toHaveLength(1);
    expect(listeners.error).toHaveBeenCalledOnce();
    socket.dispose();
  });

  it('reconnects with a fresh ticket when the login behind the ticket expires', async () => {
    vi.useFakeTimers();
    const {socket, get, listeners} = fixture();
    socket.submit('Restock?');
    await vi.advanceTimersByTimeAsync(0);
    get().close(1008, 'Authorization expired');
    await vi.advanceTimersByTimeAsync(500);
    expect(get(1).protocols).toEqual(['assistant.v1', 'ticket.second']);
    expect(listeners.error).not.toHaveBeenCalled();
    socket.dispose();
  });

  it('retries a network failure while opening, but not a refused session', async () => {
    vi.useFakeTimers();
    const {socket, transport, listeners} = fixture();
    transport.createAssistantSession
      .mockReset()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce(snapshot);
    socket.submit('Restock?');
    await vi.advanceTimersByTimeAsync(500);
    expect(FakeSocket.instances).toHaveLength(1);
    expect(listeners.error).not.toHaveBeenCalled();
    socket.dispose();

    const refused = fixture();
    refused.transport.createAssistantSession
      .mockReset()
      .mockRejectedValue(Object.assign(new Error('Forbidden'), {status: 403}));
    refused.socket.submit('Restock?');
    await vi.advanceTimersByTimeAsync(20_000);
    expect(refused.transport.createAssistantSession).toHaveBeenCalledOnce();
    expect(refused.listeners.error).toHaveBeenCalledOnce();
    refused.socket.dispose();
  });

  it('uses the configured WebSocket host or the API fallback', () => {
    expect(assistantSocketUrl('https://api.example.test', '')).toBe('wss://api.example.test/ai/ws');
    expect(assistantSocketUrl('https://api.example.test', 'wss://ai.example.test/stream')).toBe(
      'wss://ai.example.test/stream'
    );
  });
});

describe('streamEvent', () => {
  it('types turn events by their type and leaves session frames out', () => {
    const event = streamEvent({
      type: 'turn.done',
      data: {status: 'CANCELLED', tier: 0, creditsCharged: 0},
    });
    expect(event?.type === 'turn.done' && event.data.status).toBe('CANCELLED');
    expect(streamEvent({type: 'turn.ack', data: {}})).toBeUndefined();
  });
});
