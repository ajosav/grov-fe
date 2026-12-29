import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import {useQueryClient} from '@tanstack/react-query';

import {queryKeys} from '@pikazz/api';
import {useAssistantTransport} from '@pikazz/hooks';
import {
  appConfig,
  type AssistantActionsEvent,
  type AssistantAdminChart,
  type AssistantAdminDataTable,
  type AssistantAdminInsights,
  type AssistantAdminKpiCards,
  type AssistantNotice,
} from '@pikazz/models';

import {addActivity, type AssistantActivity, parseActivity} from '../../lib/assistant/activity';
import {
  type AssistantFrame,
  AssistantSocket,
  assistantSocketUrl,
  streamEvent,
} from '../../lib/assistant/socket';

export type AdminAssistantBlock =
  | AssistantAdminChart
  | AssistantAdminDataTable
  | AssistantAdminKpiCards
  | AssistantAdminInsights
  | AssistantNotice;
type AssistantAction = AssistantActionsEvent['actions'][number];

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  /** The live status of this reply: steps and reasoning summaries, timed on arrival. */
  activity?: AssistantActivity;
  blocks?: AdminAssistantBlock[];
  actions?: AssistantAction[];
  /** The text repeats a notice block of the same reply; only the notice is shown. */
  noticeOnly?: boolean;
}

/** Block types this panel draws; others (shopper cards) are skipped. */
const ADMIN_BLOCK_TYPES = new Set<string>([
  'kpi_cards',
  'data_table',
  'chart',
  'insights',
  'notice',
] satisfies AdminAssistantBlock['type'][]);

function isAdminBlock(block: {type: string}): block is AdminAssistantBlock {
  return ADMIN_BLOCK_TYPES.has(block.type);
}

function updateMessage(message: AssistantMessage, frame: AssistantFrame): AssistantMessage {
  const event = streamEvent(frame);
  if (!event) return message;
  switch (event.type) {
    case 'turn.activity': {
      // Timed by arrival: the client clock is the one the elapsed counter uses.
      const entry = parseActivity(event.data, Date.now());
      if (!entry || !message.activity) return message;
      return {...message, activity: addActivity(message.activity, entry)};
    }
    case 'assistant.message':
      return {
        ...message,
        text: [message.text, event.data.text].filter(Boolean).join(' '),
        ...(event.data.noticeOnly ? {noticeOnly: true} : {}),
      };
    case 'ui.render': {
      const block = event.data;
      if (!isAdminBlock(block)) return message;
      const blocks = message.blocks ?? [];
      const replace = blocks.some(item => item.blockId === block.blockId);
      return {
        ...message,
        blocks: replace
          ? blocks.map(item => (item.blockId === block.blockId ? block : item))
          : [...blocks, block],
      };
    }
    case 'ui.actions':
      return {...message, actions: event.data.actions};
    case 'turn.done': {
      const ended =
        message.activity && !message.activity.endedAt
          ? {...message, activity: {...message.activity, endedAt: Date.now()}}
          : message;
      if (ended.text) return ended;
      if (event.data.status === 'CANCELLED') return {...ended, text: 'Stopped.'};
      if (event.data.status === 'INTERRUPTED')
        return {...ended, text: 'This reply was interrupted. Try again.'};
      return ended;
    }
    default:
      return message;
  }
}

/** Where the panel is: changes rarely, so the top bar and launcher re-render rarely. */
interface AssistantPanelState {
  open: boolean;
  /** Full-screen instead of docked beside the page. */
  expanded: boolean;
  /** Tucked into a small floating button; the conversation is kept. */
  minimized: boolean;
  /** Questions asked in this conversation (the launcher's badge). */
  asked: number;
  show: () => void;
  close: () => void;
  /** Opens, restores from minimized, or closes: what the top-bar button does. */
  toggle: () => void;
  setExpanded: (expanded: boolean) => void;
  minimize: () => void;
  restore: () => void;
}

/** The conversation: changes with every streamed sentence; only the panel reads it. */
interface AssistantConversationState {
  messages: AssistantMessage[];
  thinking: boolean;
  canStop: boolean;
  stop: () => void;
  follow: (action: AssistantAction) => void;
  /** Adds the question and the assistant's reply, and opens the panel. */
  ask: (question: string) => void;
  newConversation: () => void;
}

const PanelContext = createContext<AssistantPanelState | null>(null);
const ConversationContext = createContext<AssistantConversationState | null>(null);

export function AssistantProvider({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [canStop, setCanStop] = useState(false);
  const transport = useAssistantTransport();
  const queryClient = useQueryClient();
  const connection = useRef<AssistantSocket | null>(null);
  const active = useRef<{messageId: string; turnId?: string; confirming: boolean} | null>(null);

  const finish = useCallback(() => {
    if (active.current?.confirming) {
      const keys = [
        queryKeys.adminProducts.lists,
        queryKeys.adminCategories.all,
        queryKeys.adminFoods.all,
        queryKeys.adminStock.all,
        queryKeys.adminInventory.all,
        queryKeys.adminProductAnalytics.all,
        queryKeys.adminAuditLogs.all,
      ];
      void Promise.all(keys.map(queryKey => queryClient.invalidateQueries({queryKey})));
    }
    active.current = null;
    setThinking(false);
    setCanStop(false);
  }, [queryClient]);

  const receive = useCallback(
    (frame: AssistantFrame) => {
      const running = active.current;
      if (!running) return;
      if (frame.type === 'turn.ack' && frame.data.clientMessageId === running.messageId) {
        running.turnId = frame.turnId;
        setCanStop(!running.confirming && Boolean(frame.turnId));
      }
      if (
        frame.type === 'turn.error' &&
        (!frame.data.clientMessageId || frame.data.clientMessageId === running.messageId)
      ) {
        setMessages(list =>
          list.map(message =>
            message.id === running.messageId
              ? {...message, text: 'Couldn’t answer this question. Try again.'}
              : message
          )
        );
        finish();
        return;
      }
      if (frame.turnId !== running.turnId || !running.turnId) return;
      setMessages(list =>
        list.map(message =>
          message.id === running.messageId ? updateMessage(message, frame) : message
        )
      );
      if (frame.type === 'turn.done') finish();
    },
    [finish]
  );

  const getConnection = useCallback(() => {
    connection.current ??= new AssistantSocket(
      assistantSocketUrl(appConfig.apiBaseUrl, appConfig.aiWsUrl),
      transport,
      {
        frame: receive,
        snapshot: snapshot => {
          const current = active.current;
          const latest = snapshot.latestTurn;
          if (!current || latest?.clientMessageId !== current.messageId) return;
          current.turnId = latest.turnId;
          setCanStop(!current.confirming && latest.status === 'RUNNING');
          if (latest.status !== 'RUNNING') {
            setMessages(list =>
              list.map(message =>
                message.id === current.messageId
                  ? {...message, text: latest.text ?? 'This turn ended.'}
                  : message
              )
            );
            finish();
          }
        },
        error: message => {
          const id = active.current?.messageId;
          setMessages(list =>
            id
              ? list.map(item => (item.id === id ? {...item, text: message} : item))
              : [...list, {id: crypto.randomUUID(), role: 'assistant', text: message}]
          );
          finish();
        },
      }
    );
    return connection.current;
  }, [finish, receive, transport]);

  useEffect(() => () => connection.current?.dispose(), []);
  const stop = useCallback(() => {
    if (active.current?.confirming) return;
    const turnId = active.current?.turnId;
    if (turnId) connection.current?.cancel(turnId);
  }, []);

  const show = useCallback(() => {
    setOpen(true);
    setMinimized(false);
  }, []);
  const close = useCallback(() => {
    setOpen(false);
    setExpanded(false);
    setMinimized(false);
  }, []);
  const minimize = useCallback(() => {
    setExpanded(false);
    setMinimized(true);
  }, []);
  const restore = useCallback(() => setMinimized(false), []);
  const toggle = useCallback(() => {
    if (open && minimized) setMinimized(false);
    else if (open) close();
    else show();
  }, [open, minimized, close, show]);
  const newConversation = useCallback(() => {
    connection.current?.dispose();
    connection.current = null;
    finish();
    setMessages([]);
  }, [finish]);

  const start = useCallback(
    (question: string, action?: AssistantAction) => {
      const text = question.trim();
      if (!text || active.current) return;
      const messageId = crypto.randomUUID();
      active.current = {messageId, confirming: action?.kind === 'execute'};
      setMessages(list => [
        ...list,
        {id: crypto.randomUUID(), role: 'user', text},
        {
          id: messageId,
          role: 'assistant',
          text: '',
          activity: {startedAt: Date.now(), entries: []},
        },
      ]);
      setThinking(true);
      setOpen(true);
      setMinimized(false);
      if (action) getConnection().action(action.actionId, messageId);
      else getConnection().submit(text, messageId);
    },
    [getConnection]
  );

  const ask = useCallback((question: string) => start(question), [start]);
  const follow = useCallback(
    (action: AssistantAction) => {
      if (action.kind === 'reply' || action.kind === 'execute') start(action.label, action);
    },
    [start]
  );

  const asked = useMemo(
    () => messages.filter(message => message.role === 'user').length,
    [messages]
  );
  const panel = useMemo<AssistantPanelState>(
    () => ({open, expanded, minimized, asked, show, close, toggle, setExpanded, minimize, restore}),
    [open, expanded, minimized, asked, show, close, toggle, minimize, restore]
  );
  const conversation = useMemo<AssistantConversationState>(
    () => ({messages, thinking, canStop, stop, follow, ask, newConversation}),
    [messages, thinking, canStop, stop, follow, ask, newConversation]
  );
  return (
    <PanelContext.Provider value={panel}>
      <ConversationContext.Provider value={conversation}>{children}</ConversationContext.Provider>
    </PanelContext.Provider>
  );
}

const MISSING = 'needs <AssistantProvider> (the admin console layout).';

/** Panel position and controls. Does not re-render while a reply streams. */
export function useAssistantPanel(): AssistantPanelState {
  const state = useContext(PanelContext);
  if (!state) throw new Error(`useAssistantPanel ${MISSING}`);
  return state;
}

/** Messages and turn controls; re-renders with every streamed sentence. */
export function useAssistantConversation(): AssistantConversationState {
  const state = useContext(ConversationContext);
  if (!state) throw new Error(`useAssistantConversation ${MISSING}`);
  return state;
}
