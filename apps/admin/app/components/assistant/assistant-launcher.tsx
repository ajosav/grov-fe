import {Sparkles} from 'lucide-react';

import {useAssistant} from './assistant-context';

/** Floating button that brings back a minimized assistant, conversation intact. */
export function AssistantLauncher() {
  const {restore, messages} = useAssistant();
  const asked = messages.filter(message => message.role === 'user').length;
  return (
    <button
      type="button"
      onClick={restore}
      aria-label="Restore the assistant"
      className="fixed bottom-4 right-4 z-40 flex h-11 items-center gap-2 rounded-pill border border-line bg-surface px-4 text-body-sm font-semibold text-ink shadow-lg transition-colors hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
    >
      <Sparkles aria-hidden className="size-4 text-flame" />
      Ask AI
      {asked > 0 ? (
        <span className="rounded-pill bg-surface-sunken px-1.5 text-chip font-normal text-ink-muted">
          {asked}
        </span>
      ) : null}
    </button>
  );
}
