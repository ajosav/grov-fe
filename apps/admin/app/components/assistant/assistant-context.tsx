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

import {useAssistantTransport} from '@grov/hooks';
import {
  appConfig,
  type AssistantActionsEvent,
  type AssistantAdminChart,
  type AssistantAdminDataTable,
  type AssistantAdminKpiCards,
  type AssistantNotice,
} from '@grov/models';

import {type AssistantFrame, AssistantSocket, assistantSocketUrl} from '../../lib/assistant/socket';

export type AdminAssistantBlock =
  AssistantAdminChart | AssistantAdminDataTable | AssistantAdminKpiCards | AssistantNotice;
type AssistantAction = AssistantActionsEvent['actions'][number];

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  blocks?: AdminAssistantBlock[];
  actions?: AssistantAction[];
}

function isBlock(
  data: Record<string, unknown>
): data is Record<string, unknown> & AdminAssistantBlock {
  return (
    typeof data.blockId === 'string' &&
    typeof data.data === 'object' &&
    data.data !== null &&
    (data.type === 'kpi_cards' ||
      data.type === 'data_table' ||
      data.type === 'chart' ||
      data.type === 'notice')
  );
}

function updateMessage(message: AssistantMessage, frame: AssistantFrame): AssistantMessage {
  const {data, type} = frame;
  if (type === 'assistant.message' && typeof data.text === 'string')
    return {...message, text: [message.text, data.text].filter(Boolean).join(' ')};
  if (type === 'ui.render' && isBlock(data)) {
    const blocks = message.blocks ?? [];
    const replace = blocks.some(block => block.blockId === data.blockId);
    return {
      ...message,
      blocks: replace
        ? blocks.map(block => (block.blockId === data.blockId ? data : block))
        : [...blocks, data],
    };
  }
  if (type === 'ui.actions' && Array.isArray(data.actions))
    return {...message, actions: data.actions as AssistantAction[]};
  if (type === 'turn.done' && frame.data.status === 'CANCELLED' && !message.text)
    return {...message, text: 'Stopped.'};
  return message;
}

interface AssistantState {
  open: boolean;
  /** Full-screen instead of docked beside the page. */
  expanded: boolean;
  /** Tucked into a small floating button; the conversation is kept. */
  minimized: boolean;
  messages: AssistantMessage[];
  thinking: boolean;
  canStop: boolean;
  stop: () => void;
  follow: (action: AssistantAction) => void;
  show: () => void;
  close: () => void;
  /** Opens, restores from minimized, or closes: what the top-bar button does. */
  toggle: () => void;
  setExpanded: (expanded: boolean) => void;
  minimize: () => void;
  restore: () => void;
  /** Adds the question and the assistant's reply, and opens the panel. */
  ask: (question: string) => void;
  newConversation: () => void;
}

const AssistantContext = createContext<AssistantState | null>(null);

export function AssistantProvider({children}: {children: ReactNode}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [thinking, setThinking] = useState(false);
  const [canStop, setCanStop] = useState(false);
  const transport = useAssistantTransport();
  const connection = useRef<AssistantSocket | null>(null);
  const active = useRef<{messageId: string; turnId?: string} | null>(null);

  const finish = useCallback(() => {
    active.current = null;
    setThinking(false);
    setCanStop(false);
  }, []);

  const receive = useCallback(
    (frame: AssistantFrame) => {
      const running = active.current;
      if (!running) return;
      if (frame.type === 'turn.ack' && frame.data.clientMessageId === running.messageId) {
        running.turnId = frame.turnId;
        setCanStop(Boolean(frame.turnId));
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
          setCanStop(latest.status === 'RUNNING');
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
    (question: string, actionId?: string) => {
      const text = question.trim();
      if (!text || active.current) return;
      const messageId = crypto.randomUUID();
      active.current = {messageId};
      setMessages(list => [
        ...list,
        {id: crypto.randomUUID(), role: 'user', text},
        {id: messageId, role: 'assistant', text: ''},
      ]);
      setThinking(true);
      setOpen(true);
      setMinimized(false);
      if (actionId) getConnection().action(actionId, messageId);
      else getConnection().submit(text, messageId);
    },
    [getConnection]
  );

  const ask = useCallback((question: string) => start(question), [start]);
  const follow = useCallback(
    (action: AssistantAction) => {
      if (action.kind === 'reply') start(action.label, action.actionId);
    },
    [start]
  );

  const value = useMemo<AssistantState>(
    () => ({
      open,
      expanded,
      minimized,
      messages,
      thinking,
      canStop,
      stop,
      follow,
      show,
      close,
      toggle,
      setExpanded,
      minimize,
      restore,
      ask,
      newConversation,
    }),
    [
      open,
      expanded,
      minimized,
      messages,
      thinking,
      canStop,
      stop,
      follow,
      show,
      close,
      toggle,
      minimize,
      restore,
      ask,
      newConversation,
    ]
  );
  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantState {
  const state = useContext(AssistantContext);
  if (!state) throw new Error('useAssistant needs <AssistantProvider> (the admin console layout).');
  return state;
}
