import {screen} from '@testing-library/react';

import type {AssistantActionsEvent} from '@pikazz/models';
import {renderWithProviders} from '@pikazz/test-utils';

import {adminAssistantPath} from '../../../lib/assistant/screens';
import type {AdminAssistantBlock} from '../assistant-context';
import {AssistantBlock} from './index';

// Golden payloads from grov-be/openapi/fixtures/assistant.
const sources = import.meta.glob<AdminAssistantBlock>('./__fixtures__/admin-*.json', {
  eager: true,
  import: 'default',
});
const blocks = Object.entries(sources).filter(([file]) => !file.endsWith('navigate-action.json'));
const navigations = Object.entries(sources).filter(([file]) =>
  file.endsWith('navigate-action.json')
);

describe('assistant blocks', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        disconnect() {}
      }
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it.each(blocks)('renders %s', (_file, block) => {
    if (block.type === 'notice') throw new Error('Unexpected notice fixture');
    renderWithProviders(<AssistantBlock block={block} />);
    expect(screen.getByText(block.data.title)).toBeInTheDocument();
    expect(screen.getByText(/At Lekki store · As of/)).toBeInTheDocument();
    if (block.type === 'data_table')
      expect(screen.getAllByRole('row')).toHaveLength(block.data.rows.length + 1);
    if (block.type === 'kpi_cards')
      expect(screen.getByText(block.data.items[0]?.label ?? '')).toBeInTheDocument();
    if (block.type === 'chart') expect(screen.getByRole('table')).toBeInTheDocument();
    if (block.type === 'insights') {
      expect(screen.getByText(block.data.summary)).toBeInTheDocument();
      expect(screen.getAllByLabelText('Evidence')).toHaveLength(block.data.findings.length);
    }
  });

  it.each(navigations)('filters navigation in %s against current access', (_file, fixture) => {
    const action = (fixture as unknown as AssistantActionsEvent).actions[0];
    if (!action?.screen) throw new Error('Invalid navigation fixture');
    expect(adminAssistantPath(action.screen, null)).toBeUndefined();
    expect(
      adminAssistantPath(action.screen, {
        version: 1,
        audiences: ['admin'],
        memberships: [],
        admin: {permissions: ['stock.read'], roles: [], stores: 'ALL'},
      })
    ).toBe('/stock/restock');
  });
  it('links a saved draft to its receipt in Goods received', () => {
    expect(
      adminAssistantPath(
        {screen: 'stock.grns', params: {status: 'DRAFT', grnId: 'receipt-id'}},
        {
          version: 1,
          audiences: ['admin'],
          memberships: [],
          admin: {permissions: ['stock.read'], roles: [], stores: 'ALL'},
        }
      )
    ).toBe('/stock/goods-received?status=DRAFT&grnId=receipt-id');
  });
});
