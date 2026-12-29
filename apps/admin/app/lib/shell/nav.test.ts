import {describe, expect, it} from 'vitest';

import {type PermissionKey, PERMISSIONS} from '@pikazz/models';
import type {PermissionRequirement} from '@pikazz/shared';

import {paths} from '../../paths';
import {activeTrail, firstPage, flattenNav, visibleNav} from './nav';

const holding =
  (...held: PermissionKey[]) =>
  ({allOf = [], anyOf = []}: PermissionRequirement) =>
    allOf.every(k => held.includes(k)) && (anyOf.length === 0 || anyOf.some(k => held.includes(k)));

describe('admin nav', () => {
  it('hides pages without permission and drops empty sections', () => {
    const {groups} = visibleNav(holding(PERMISSIONS.STOCK.READ));
    const labels = groups.flatMap(g => g.entries.map(e => e.label));
    expect(labels).toEqual(['Dashboard', 'Analytics and reports', 'Stock']);
    const stock = groups[1]?.entries[0];
    expect(stock?.kind === 'section' ? stock.children.map(c => c.label) : []).toEqual([
      'Stock levels',
      'Restock planner',
      'Movements',
      'Goods received',
      'Batches',
      'Transfers',
      'Stock counts',
      'Locations',
    ]);
  });

  it('groups Orders and Customers under Sales, and leads Commerce with Foods', () => {
    const {groups} = visibleNav(() => true);
    const labelsOf = (group: string) =>
      groups.find(g => g.label === group)?.entries.map(e => e.label);
    expect(labelsOf('Market')).toEqual(['Supply and availability', 'Market intelligence']);
    expect(labelsOf('Sales')).toEqual(['Orders', 'Customers']);
    expect(labelsOf('Commerce')).toEqual(['Foods', 'Catalogue', 'Stock']);
    expect(labelsOf('Food and planning')).toEqual(['Meals', 'Planning']);
  });

  it('opens a section on its first visible page', () => {
    const {groups} = visibleNav(holding(PERMISSIONS.STOCK.READ));
    const stock = groups.flatMap(g => g.entries).find(e => e.label === 'Stock');
    expect(stock && firstPage(stock)?.to).toBe(paths.stockLevels);
  });

  it('finds the section trail for a deep link', () => {
    const {groups, footer} = visibleNav(() => true);
    const trails = flattenNav([...groups.flatMap(g => g.entries), ...footer]);
    const trail = activeTrail(trails, paths.cities);
    expect(trail?.page.label).toBe('Cities');
    expect(trail?.sections.map(s => s.id)).toEqual(['stores']);
    expect(activeTrail(trails, '/')?.page.label).toBe('Dashboard');
    expect(activeTrail(trails, '/orders/123')?.page.label).toBe('Orders');
    expect(activeTrail(trails, paths.analytics)?.page.label).toBe('Analytics and reports');
    expect(activeTrail(trails, paths.customers)?.page.label).toBe('Customers');
    for (const [path, label] of [
      [paths.marketIntelligence, 'Intelligence'],
      [paths.marketPrices, 'Prices and forecasts'],
      [paths.marketMappings, 'Source mappings'],
      [paths.cropCalendar, 'Crop calendar'],
    ] as const) {
      expect(activeTrail(trails, path)).toMatchObject({
        page: {label},
        sections: [{id: 'market-intelligence'}],
      });
    }
    expect(activeTrail(trails, paths.productIntelligence)?.page.label).toBe('Products');
    expect(activeTrail(trails, '/foods/abc')?.page.label).toBe('All foods');
    expect(activeTrail(trails, paths.foodSetup)?.page.label).toBe('Setup gaps');
    expect(activeTrail(trails, paths.foodSetup)?.sections.map(s => s.id)).toEqual(['foods']);
    expect(activeTrail(trails, paths.productAnalytics)?.sections.map(s => s.id)).toEqual([
      'catalogue',
    ]);
  });
});
