import type {AssistantConversation} from '@pikazz/models';

import {toMessages, whenLabel} from './assistant-history';

describe('whenLabel', () => {
  const now = new Date('2026-11-29T15:00:00+01:00');

  it('reads like a chat list in WAT', () => {
    expect(whenLabel('2026-11-29T09:05:00+01:00', now)).toBe('09:05');
    expect(whenLabel('2026-11-28T22:00:00+01:00', now)).toBe('Yesterday');
    expect(whenLabel('2026-11-25T10:00:00+01:00', now)).toBe('Wednesday');
    expect(whenLabel('2026-10-02T10:00:00+01:00', now)).toBe('02/10/2026');
  });
});

describe('toMessages', () => {
  it('turns each saved exchange into a question and an answer, keeping admin blocks only', () => {
    const conversation = {
      id: 'c1',
      title: 'Restock',
      createdAt: '2026-11-29T09:00:00.000Z',
      lastMessageAt: '2026-11-29T09:00:00.000Z',
      hiddenCount: 0,
      messages: [
        {
          turnId: 't1',
          question: 'What should I restock?',
          answer: 'Rice and beans.',
          createdAt: '2026-11-29T09:00:00.000Z',
          blocks: [
            {blockId: 'b1', type: 'notice', data: {variant: 'info', text: 'Low stock'}},
            {blockId: 'b2', type: 'order_status', data: {}},
          ],
        },
      ],
    } as unknown as AssistantConversation;

    const [question, answer] = toMessages(conversation);
    expect(question).toMatchObject({role: 'user', text: 'What should I restock?'});
    expect(answer).toMatchObject({role: 'assistant', text: 'Rice and beans.'});
    expect(answer?.blocks?.map(block => block.blockId)).toEqual(['b1']);
    expect(answer?.actions).toBeUndefined();
  });
});
