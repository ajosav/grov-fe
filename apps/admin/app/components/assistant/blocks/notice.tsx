import type {AssistantNotice} from '@pikazz/models';
import {Alert} from '@pikazz/ui';

export function AssistantNoticeBlock({block}: {block: AssistantNotice}) {
  return <Alert tone={block.data.variant === 'error' ? 'danger' : 'info'}>{block.data.text}</Alert>;
}
