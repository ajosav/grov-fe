import {useState} from 'react';

import {render, screen} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {describe, expect, it} from 'vitest';

import {FoodSeasonFields, type FoodSeasonSelection} from './food-fields';

function EditableSeason() {
  const [value, setValue] = useState<FoodSeasonSelection>({
    seasonStatus: 'TAGGED',
    seasonMonths: [],
  });
  return <FoodSeasonFields value={value} onChange={setValue} />;
}

describe('food season fields', () => {
  it('toggles month chips with the keyboard and announces whether each month is selected', async () => {
    const user = userEvent.setup();
    render(<EditableSeason />);
    await user.tab();
    expect(screen.getByRole('combobox', {name: 'Season'})).toHaveFocus();
    await user.tab();

    const january = screen.getByRole('button', {name: 'January'});
    expect(january).toHaveFocus();
    expect(january).toHaveAttribute('aria-pressed', 'false');
    await user.keyboard(' ');
    expect(january).toHaveAttribute('aria-pressed', 'true');
    await user.keyboard('{Enter}');
    expect(january).toHaveAttribute('aria-pressed', 'false');
  });
});
