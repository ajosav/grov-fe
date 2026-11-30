import type {AssistantNotice} from '@grov/models';
import {Alert} from '@grov/ui';

export function AssistantNoticeBlock({block}: {block: AssistantNotice}) {
  return <Alert tone={block.data.variant === 'error' ? 'danger' : 'info'}>{block.data.text}</Alert>;
}
