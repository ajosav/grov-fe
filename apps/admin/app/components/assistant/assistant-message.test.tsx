import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type {AssistantMessage} from './assistant-context';
import {AssistantMessageItem} from './assistant-message';

vi.mock('@pikazz/shared', () => ({usePermissions: () => ({access: null})}));

const action = {
  actionId: '00000000-0000-4000-8000-000000000001',
  kind: 'execute',
  label: 'Post stock receipt',
  refs: [],
} as const;

const message: AssistantMessage = {
  id: 'reply',
  role: 'assistant',
  text: 'Review the stock receipt.',
  actions: [{...action, refs: []}],
};

it('confirms the current preview by keyboard and hides expired confirmations', async () => {
  const onFollow = vi.fn();
  const user = userEvent.setup();
  const {rerender} = render(
    <AssistantMessageItem message={message} canConfirm onFollow={onFollow} />
  );
  await user.tab();
  expect(screen.getByRole('button', {name: action.label})).toHaveFocus();
  await user.keyboard('{Enter}');
  expect(onFollow).toHaveBeenCalledExactlyOnceWith(action);

  rerender(<AssistantMessageItem message={message} canConfirm busy onFollow={onFollow} />);
  expect(screen.getByRole('button', {name: action.label})).toBeDisabled();
  rerender(<AssistantMessageItem message={message} onFollow={onFollow} />);
  expect(screen.queryByRole('button', {name: action.label})).toBeNull();
});

it('shows the reply without the empty-result card from conversation history', () => {
  render(
    <AssistantMessageItem
      message={{
        ...message,
        text: 'No matching foods were found.',
        blocks: [
          {
            blockId: 'turn:search_foods:1:empty',
            type: 'notice',
            data: {variant: 'info', text: 'Nothing to show for that.'},
          },
        ],
      }}
    />
  );

  expect(screen.getByText('No matching foods were found.')).toBeVisible();
  expect(screen.queryByText('Nothing to show for that.')).toBeNull();
});

it('shows a notice once when the reply text only repeats it', () => {
  const text = 'Too many questions at once. Try again in a minute.';
  render(
    <AssistantMessageItem
      message={{
        id: 'notice',
        role: 'assistant',
        text,
        noticeOnly: true,
        blocks: [{blockId: 't:notice', type: 'notice', data: {variant: 'busy', text}}],
      }}
    />
  );
  expect(screen.getAllByText(text)).toHaveLength(1);
});
