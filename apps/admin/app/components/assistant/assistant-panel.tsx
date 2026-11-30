import {type FormEvent, useEffect, useRef, useState} from 'react';

import {
  ArrowUp,
  Boxes,
  CalendarDays,
  History,
  LineChart,
  Maximize2,
  Minimize2,
  Minus,
  PackagePlus,
  Plus,
  Search,
  TrendingDown,
  X,
} from 'lucide-react';

import {PERMISSIONS} from '@grov/models';
import {usePermissions} from '@grov/shared';
import {Button, cn, Input} from '@grov/ui';

import {greetingFor} from '../../lib/dashboard/greeting';
import {useSupport} from '../support';
import {useAssistantConversation, useAssistantPanel} from './assistant-context';
import {AssistantHistoryList, AssistantPastConversation} from './assistant-history';
import {AssistantMessageItem} from './assistant-message';

/** Starting points from the plan's assistant (doc 38 §8), each answered from the store's own data. */
/** Per browser: once dismissed, the support hint stays hidden. */
const SUPPORT_HINT_KEY = 'grov.admin.assistant.supportHintDismissed';

function useSupportHint(): [visible: boolean, dismiss: () => void] {
  const [visible, setVisible] = useState(() => {
    try {
      return window.localStorage.getItem(SUPPORT_HINT_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const dismiss = () => {
    setVisible(false);
    try {
      window.localStorage.setItem(SUPPORT_HINT_KEY, '1');
    } catch {
      // Private mode: hidden for this visit only.
    }
  };
  return [visible, dismiss];
}

const STARTERS = [
  {icon: CalendarDays, title: 'Daily summary', question: 'How did sales do this week?'},
  {icon: Boxes, title: 'Restock', question: 'What should I restock?'},
  {icon: TrendingDown, title: 'Why sales moved', question: 'Why have sales not moved this week?'},
  {
    icon: LineChart,
    title: 'Margins',
    question: 'Which products have thin margins?',
    permission: PERMISSIONS.STOCK.COST_READ,
  },
  {
    icon: Search,
    title: 'Find foods',
    question: 'Show me the food list.',
    permission: PERMISSIONS.FOODS.READ,
  },
  {
    icon: Plus,
    title: 'Create product',
    question: 'Help me create a draft product.',
    permission: PERMISSIONS.PRODUCTS.MANAGE,
  },
  {
    icon: PackagePlus,
    title: 'Receive stock',
    question: 'Help me record a delivery that just arrived.',
    permission: PERMISSIONS.STOCK.RECEIVE,
  },
] as const;

export interface AssistantPanelProps {
  className?: string;
}

export function AssistantPanel({className}: AssistantPanelProps) {
  const {close, expanded, setExpanded, minimize} = useAssistantPanel();
  const {messages, ask, newConversation, thinking, canStop, stop, follow} =
    useAssistantConversation();
  const {can} = usePermissions();
  const starters = STARTERS.filter(item => !('permission' in item) || can(item.permission));
  const support = useSupport();
  const [supportHint, dismissSupportHint] = useSupportHint();
  const [draft, setDraft] = useState('');
  const [now] = useState(() => new Date());
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLLIElement>(null);
  const started = messages.length > 0;
  /** What the body shows: the live chat, the history list, or one past conversation. */
  const [view, setView] = useState<'chat' | 'history' | {conversationId: string}>('chat');
  const browsing = view !== 'chat';
  // A question asked from elsewhere (an "Ask AI" button) brings the live chat back.
  const asked = useRef(messages.length);
  useEffect(() => {
    if (messages.length > asked.current) setView('chat');
    asked.current = messages.length;
  }, [messages.length]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);
  useEffect(() => {
    endRef.current?.scrollIntoView?.({block: 'end'});
  }, [messages]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!draft.trim() || thinking) return;
    ask(draft);
    setDraft('');
  };

  return (
    <div
      className={cn(
        'mx-auto flex h-full min-h-0 w-full flex-col bg-surface',
        expanded && 'max-w-3xl',
        className
      )}
    >
      <header className="flex h-14 shrink-0 items-center gap-1 px-3">
        <h2 className="min-w-0 flex-1 truncate px-1 text-body font-bold">
          {browsing ? 'Conversations' : (messages[0]?.text ?? 'New conversation')}
        </h2>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="History"
          aria-pressed={browsing}
          onClick={() => setView(browsing ? 'chat' : 'history')}
        >
          <History aria-hidden />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="New conversation"
          disabled={!started && !browsing}
          onClick={() => {
            newConversation();
            setView('chat');
          }}
        >
          <Plus aria-hidden />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Minimize the assistant"
          onClick={minimize}
        >
          <Minus aria-hidden />
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={expanded ? 'Exit full screen' : 'Expand to full screen'}
          aria-pressed={expanded}
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? <Minimize2 aria-hidden /> : <Maximize2 aria-hidden />}
        </Button>
        <Button size="icon-sm" variant="ghost" aria-label="Close the assistant" onClick={close}>
          <X aria-hidden />
        </Button>
      </header>

      {supportHint ? (
        <div className="relative mx-3 flex items-center justify-between gap-3 rounded-lg border border-line px-3 py-2">
          <span className="text-body-sm">Need more help?</span>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              close();
              support.open();
            }}
          >
            Support
          </Button>
          {/* Sits on the card's top-right corner, half outside, so it never crowds the Support button. */}
          <button
            type="button"
            aria-label="Dismiss the support hint"
            onClick={dismissSupportHint}
            className="absolute -top-2 -right-2 flex size-5 items-center justify-center rounded-pill border border-line bg-surface text-ink-muted shadow-sm transition-colors before:absolute before:-inset-2 before:content-[''] hover:bg-surface-sunken hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none"
          >
            <X aria-hidden className="size-3" />
          </button>
        </div>
      ) : null}

      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4">
        {view === 'history' ? (
          <AssistantHistoryList
            onOpen={conversationId => setView({conversationId})}
            onBack={() => setView('chat')}
          />
        ) : typeof view === 'object' ? (
          <AssistantPastConversation id={view.conversationId} onBack={() => setView('history')} />
        ) : started ? (
          <ol className="grid gap-4" aria-live="polite">
            {messages.map(message => (
              <AssistantMessageItem
                key={message.id}
                message={message}
                running={thinking && messages.at(-1)?.id === message.id}
                busy={thinking}
                canConfirm={messages.at(-1)?.id === message.id}
                onFollow={follow}
              />
            ))}
            {thinking ? (
              <li className="flex justify-end px-2">
                <Button size="sm" variant="ghost" onClick={stop} disabled={!canStop}>
                  Stop
                </Button>
              </li>
            ) : null}
            <li ref={endRef} />
          </ol>
        ) : (
          <div className="grid gap-6">
            <div className="grid justify-items-center gap-3 pt-6 text-center">
              {/* Decorative: the greeting below carries the meaning. Motion stops under reduced-motion. */}
              <img
                src="/illustrations/market-bot.svg"
                alt=""
                width={160}
                height={120}
                className="h-auto w-40 select-none"
                draggable={false}
              />
              <div className="grid gap-0.5">
                <p className="text-title-sm">{greetingFor(now)}.</p>
                <p className="text-body-sm text-ink-muted">What are we doing today?</p>
              </div>
            </div>
            <ul className="grid gap-2">
              {starters.map(({icon: Icon, title, question}) => (
                <li key={title}>
                  <button
                    type="button"
                    onClick={() => ask(question)}
                    className="flex w-full items-center gap-3 rounded-lg border border-line bg-surface px-3 py-2.5 text-left transition-colors hover:bg-surface-sunken focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
                  >
                    <span
                      aria-hidden
                      className="flex size-9 shrink-0 items-center justify-center rounded-md bg-surface-sunken text-ink-muted [&_svg]:size-4"
                    >
                      <Icon />
                    </span>
                    <span className="grid min-w-0">
                      <span className="truncate text-body-sm font-semibold">{title}</span>
                      <span className="truncate text-chip font-normal text-ink-muted">
                        {question}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className={cn('grid shrink-0 gap-2 p-3', browsing && 'hidden')}>
        <p className="rounded-lg bg-surface-sunken px-3 py-2 text-chip font-normal text-ink-muted">
          Afrike answers from the data you can see in the admin.
        </p>
        <form onSubmit={submit} className="flex items-center gap-2">
          <Input
            ref={inputRef}
            aria-label="Ask the assistant"
            placeholder="Ask about sales, stock or prices"
            value={draft}
            maxLength={4096}
            onChange={event => setDraft(event.target.value)}
          />
          <Button type="submit" size="icon" aria-label="Send" disabled={!draft.trim() || thinking}>
            <ArrowUp aria-hidden />
          </Button>
        </form>
      </div>
    </div>
  );
}
