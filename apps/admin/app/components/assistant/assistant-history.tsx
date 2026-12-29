import {ArrowLeft, MessageSquare, Trash2} from 'lucide-react';

import {
  useAssistantConversation,
  useAssistantConversations,
  useDeleteAssistantConversation,
} from '@pikazz/hooks';
import type {AssistantConversation} from '@pikazz/models';
import {Button} from '@pikazz/ui';

import type {AdminAssistantBlock, AssistantMessage} from './assistant-context';
import {AssistantMessageItem} from './assistant-message';

const LAGOS = 'Africa/Lagos';
const day = new Intl.DateTimeFormat('en-CA', {timeZone: LAGOS});
const time = new Intl.DateTimeFormat('en-GB', {
  timeZone: LAGOS,
  hour: '2-digit',
  minute: '2-digit',
});
const weekday = new Intl.DateTimeFormat('en-GB', {timeZone: LAGOS, weekday: 'long'});
const date = new Intl.DateTimeFormat('en-GB', {
  timeZone: LAGOS,
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

/** "14:05" today, "Yesterday", a weekday this week, else DD/MM/YYYY (WAT). */
export function whenLabel(iso: string, now = new Date()): string {
  const at = new Date(iso);
  const days = Math.round((Date.parse(day.format(now)) - Date.parse(day.format(at))) / 86_400_000);
  if (days <= 0) return time.format(at);
  if (days === 1) return 'Yesterday';
  if (days < 7) return weekday.format(at);
  return date.format(at);
}

const ADMIN_BLOCKS = new Set(['kpi_cards', 'data_table', 'chart', 'insights', 'notice']);

/** A saved conversation as chat bubbles; buttons are left out (their session has ended). */
export function toMessages(conversation: AssistantConversation): AssistantMessage[] {
  return conversation.messages.flatMap(message => [
    {id: `${message.turnId}:q`, role: 'user' as const, text: message.question},
    {
      id: `${message.turnId}:a`,
      role: 'assistant' as const,
      text: message.answer,
      blocks: message.blocks.filter((block): block is AdminAssistantBlock =>
        ADMIN_BLOCKS.has(block.type)
      ),
      // A notice-only reply saves its notice as `<turnId>:notice`; show the notice once.
      noticeOnly: message.blocks.some(block => block.blockId === `${message.turnId}:notice`),
    },
  ]);
}

interface AssistantHistoryListProps {
  onOpen: (id: string) => void;
  onBack: () => void;
}

/** The admin's own past conversations, newest first (kept for 90 days). */
export function AssistantHistoryList({onOpen, onBack}: AssistantHistoryListProps) {
  const history = useAssistantConversations();
  const remove = useDeleteAssistantConversation();
  const items = history.data?.pages.flatMap(page => page.items) ?? [];

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label="Back to the chat" onClick={onBack}>
          <ArrowLeft aria-hidden />
        </Button>
        <h3 className="text-body-sm font-semibold">History</h3>
      </div>

      {history.isPending ? (
        <p className="px-1 text-body-sm text-ink-muted">Loading your conversations…</p>
      ) : history.isError ? (
        <div className="grid justify-items-start gap-2 px-1">
          <p className="text-body-sm text-ink-muted">Couldn’t load your conversations.</p>
          <Button size="sm" variant="outline" onClick={() => void history.refetch()}>
            Try again
          </Button>
        </div>
      ) : items.length === 0 ? (
        <p className="px-1 text-body-sm text-ink-muted">
          No past conversations yet. Chats are kept for 90 days.
        </p>
      ) : (
        <>
          <ul className="grid gap-1" aria-label="Past conversations">
            {items.map(item => (
              <li key={item.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onOpen(item.id)}
                  className="flex w-full min-w-0 items-center gap-3 rounded-lg px-2 py-2 pr-10 text-left transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus motion-reduce:transition-none"
                >
                  <MessageSquare aria-hidden className="size-4 shrink-0 text-ink-muted" />
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate text-body-sm">{item.title}</span>
                    <span className="text-chip font-normal text-ink-muted">
                      {whenLabel(item.lastMessageAt)} · {item.messageCount}{' '}
                      {item.messageCount === 1 ? 'question' : 'questions'}
                    </span>
                  </span>
                </button>
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Delete “${item.title}”`}
                  disabled={remove.isPending && remove.variables === item.id}
                  onClick={() => remove.mutate(item.id)}
                  className="absolute top-1/2 right-1 -translate-y-1/2 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 focus-visible:opacity-100"
                >
                  <Trash2 aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          {history.hasNextPage ? (
            <Button
              size="sm"
              variant="ghost"
              className="justify-self-center"
              disabled={history.isFetchingNextPage}
              onClick={() => void history.fetchNextPage()}
            >
              {history.isFetchingNextPage ? 'Loading…' : 'Show older'}
            </Button>
          ) : null}
        </>
      )}
    </div>
  );
}

interface AssistantPastConversationProps {
  id: string;
  onBack: () => void;
}

/** A saved conversation, read-only. */
export function AssistantPastConversation({id, onBack}: AssistantPastConversationProps) {
  const conversation = useAssistantConversation(id);
  const data = conversation.data;

  return (
    <div className="grid gap-4">
      <div className="flex min-w-0 items-center gap-1">
        <Button size="icon-sm" variant="ghost" aria-label="Back to history" onClick={onBack}>
          <ArrowLeft aria-hidden />
        </Button>
        <div className="grid min-w-0">
          <h3 className="truncate text-body-sm font-semibold">{data?.title ?? 'Conversation'}</h3>
          {data ? (
            <p className="text-chip font-normal text-ink-muted">{whenLabel(data.lastMessageAt)}</p>
          ) : null}
        </div>
      </div>

      {conversation.isPending ? (
        <p className="px-1 text-body-sm text-ink-muted">Loading…</p>
      ) : conversation.isError || !data ? (
        <p className="px-1 text-body-sm text-ink-muted">
          This conversation is no longer available.
        </p>
      ) : (
        <>
          {data.hiddenCount > 0 ? (
            <p className="rounded-lg bg-surface-sunken px-3 py-2 text-chip font-normal text-ink-muted">
              {data.hiddenCount === 1 ? '1 answer is' : `${data.hiddenCount} answers are`} hidden
              because your access has changed since.
            </p>
          ) : null}
          {data.messages.length > 0 ? (
            <ol className="grid gap-4">
              {toMessages(data).map(message => (
                <AssistantMessageItem key={message.id} message={message} />
              ))}
            </ol>
          ) : null}
        </>
      )}
    </div>
  );
}
