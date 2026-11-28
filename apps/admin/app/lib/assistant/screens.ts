import {type AssistantAdminScreenLink, PERMISSIONS} from '@grov/models';
import {hasPermissions, type PermissionRequirement} from '@grov/shared';

import {paths, productPath} from '../../paths';

type ScreenId = AssistantAdminScreenLink['screen'];

const SCREENS: Record<ScreenId, {to: string; keys: string[]; requires?: PermissionRequirement}> = {
  dashboard: {to: paths.dashboard, keys: []},
  analytics: {to: paths.analytics, keys: []},
  'stock.levels': {
    to: paths.stockLevels,
    keys: ['view', 'q'],
    requires: {allOf: [PERMISSIONS.STOCK.READ]},
  },
  'stock.restock': {to: paths.stockRestock, keys: [], requires: {allOf: [PERMISSIONS.STOCK.READ]}},
  'stock.batches': {
    to: paths.stockBatches,
    keys: ['productId'],
    requires: {allOf: [PERMISSIONS.STOCK.READ]},
  },
  'stock.grns': {
    to: paths.stockGrns,
    keys: ['status'],
    requires: {allOf: [PERMISSIONS.STOCK.READ]},
  },
  'stock.transfers': {
    to: paths.stockTransfers,
    keys: ['status'],
    requires: {allOf: [PERMISSIONS.STOCK.READ]},
  },
  'catalogue.products': {
    to: paths.products,
    keys: ['view', 'performance', 'profitability', 'q'],
    requires: {allOf: [PERMISSIONS.PRODUCTS.READ]},
  },
  'catalogue.product': {
    to: paths.products,
    keys: [],
    requires: {allOf: [PERMISSIONS.PRODUCTS.READ]},
  },
  'audit.logs': {
    to: paths.auditLogs,
    keys: ['action', 'entityType'],
    requires: {allOf: [PERMISSIONS.AUDIT.LOGS_READ]},
  },
};

const PRODUCT_TAB: Record<string, string> = {
  performance: 'analytics',
  stock: 'inventory',
  pricing: 'pricing',
  overview: 'overview',
  analytics: 'analytics',
  inventory: 'inventory',
  information: 'information',
};

export function adminAssistantPath(
  link: AssistantAdminScreenLink,
  access: Parameters<typeof hasPermissions>[0]
) {
  if (!Object.hasOwn(SCREENS, link.screen)) return;
  const route = SCREENS[link.screen];
  if (route.requires && !hasPermissions(access, route.requires)) return;
  if (link.screen === 'catalogue.product') {
    const productId = link.params.productId;
    const tab = link.params.tab;
    if (!productId) return;
    return productPath(
      productId,
      tab && Object.hasOwn(PRODUCT_TAB, tab) ? PRODUCT_TAB[tab] : undefined
    );
  }

  const params = new URLSearchParams();
  for (const key of route.keys) {
    const value = link.params[key];
    if (!value) continue;
    if (key === 'profitability' && !hasPermissions(access, {allOf: [PERMISSIONS.STOCK.COST_READ]}))
      continue;
    if (link.screen === 'audit.logs')
      params.append('f', `${key === 'entityType' ? 'entity' : key}:is:${value}`);
    else params.set(key, value);
  }
  const query = params.toString();
  return query ? `${route.to}?${query}` : route.to;
}
