import {describe, expect, it} from 'vitest';

import {formatUsd} from './format-usd';

describe('formatUsd', () => {
  it.each([
    [null, '—'],
    [0, '$0.00'],
    [2_505_000, '$2.51'],
    [1_234_000_000, '$1,234.00'],
  ])('formats %s microdollars', (amount, expected) => expect(formatUsd(amount)).toBe(expected));
});
