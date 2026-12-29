import {Sparkles} from 'lucide-react';
import {Link} from 'react-router';

import {usePermissions} from '@pikazz/shared';
import {Button} from '@pikazz/ui';

import {adminAssistantPath} from '../../lib/assistant/screens';
import {AssistantActivity} from './assistant-activity';
import type {AssistantMessage} from './assistant-context';
import {AssistantBlock} from './blocks';

type AssistantAction = NonNullable<AssistantMessage['actions']>[number];

interface AssistantMessageItemProps {
  message: AssistantMessage;
  /** This reply is still being written. */
  running?: boolean;
  /** Any reply is being written: follow-up buttons wait. */
  busy?: boolean;
  /** Write confirmations belong to the latest reply. */
  canConfirm?: boolean;
  /** Absent in a past conversation: its buttons belonged to a session that has ended. */
  onFollow?: (action: AssistantAction) => void;
}

/** One chat bubble: the question, or the reply with its live status, data blocks and buttons. */
export function AssistantMessageItem({
  message,
  running = false,
  busy = false,
  canConfirm = false,
  onFollow,
}: AssistantMessageItemProps) {
  const {access} = usePermissions();

  if (message.role === 'user')
    return (
      <li className="flex justify-end">
        <p className="max-w-[85%] rounded-lg bg-surface-sunken px-3 py-2 text-body-sm">
          {message.text}
        </p>
      </li>
    );

  const blocks = message.blocks?.filter(
    block => !(block.type === 'notice' && block.blockId.endsWith(':empty'))
  );

  return (
    <li className="flex gap-2">
      <span
        aria-hidden
        className="flex size-7 shrink-0 items-center justify-center rounded-pill bg-flame-tint text-flame-strong [&_svg]:size-4"
      >
        <Sparkles />
      </span>
      <div className="grid min-w-0 flex-1 justify-items-start gap-2">
        {message.activity ? (
          <AssistantActivity activity={message.activity} running={running} />
        ) : null}
        {blocks?.map(block => (
          <AssistantBlock key={block.blockId} block={block} />
        ))}
        {message.text && !message.noticeOnly ? (
          <p className="text-body-sm">{message.text}</p>
        ) : null}
        {onFollow
          ? message.actions?.map(action => {
              const to =
                action.kind === 'navigate' && action.screen
                  ? adminAssistantPath(action.screen, access)
                  : undefined;
              if (to)
                return (
                  <Button key={action.actionId} asChild size="sm" variant="outline">
                    <Link to={to}>{action.label}</Link>
                  </Button>
                );
              const confirms = action.kind === 'execute' && canConfirm;
              return action.kind === 'reply' || confirms ? (
                <Button
                  key={action.actionId}
                  size="sm"
                  variant={confirms ? 'primary' : 'outline'}
                  disabled={busy}
                  onClick={() => onFollow(action)}
                >
                  {action.label}
                </Button>
              ) : null;
            })
          : null}
      </div>
    </li>
  );
}
