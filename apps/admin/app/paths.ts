export const paths = {
  dashboard: '/',
  signIn: '/sign-in',
  forgotPassword: '/forgot-password',
  resetPassword: '/reset-password',
  finishAccount: '/finish-account',
  invite: '/invite',
  settings: '/settings',
  designSystem: '/design-system',

  analytics: '/analytics',
  orders: '/orders',
  customers: '/customers',
  support: '/support',

  products: '/catalogue/products',
  productAnalytics: '/catalogue/analytics',
  productIntelligence: '/catalogue/intelligence',
  newProduct: '/catalogue/products/new',
  categories: '/catalogue/categories',
  listings: '/catalogue/listings',
  shopperRequests: '/catalogue/requests',

  supply: '/market/supply',
  cropCalendar: '/market/crop-calendar',
  cropCalendarReview: '/market/crop-calendar/review',
  marketMappings: '/market/mappings',
  marketPrices: '/market/prices',
  marketIntelligence: '/market-intelligence',

  stockLevels: '/stock/levels',
  /** Under Stock levels, so the breadcrumb and nav stay on Stock levels. */
  stockMetrics: '/stock/levels/metrics',
  stockRestock: '/stock/restock',
  stockMovements: '/stock/movements',
  stockReceipts: '/stock/receipts',
  stockGrns: '/stock/goods-received',
  stockBatches: '/stock/batches',
  stockTransfers: '/stock/transfers',
  stockCounts: '/stock/counts',
  stockLocations: '/stock/locations',
  suppliers: '/stock/suppliers',

  /** Food is what Pikazz sells: its own section, ahead of the catalogue. */
  foods: '/foods',
  newFood: '/foods/new',
  foodSetup: '/foods/setup',
  meals: '/meals/library',

  householdPlans: '/planning/plans',
  householdExtras: '/planning/extras',
  planPreview: '/planning/preview',
  generationLog: '/planning/generation',
  plannerChanges: '/planning/changes',

  stores: '/stores',
  newStore: '/stores/new',
  cities: '/stores/cities',

  roles: '/access/roles',
  aiUsage: '/access/ai-usage',
  staff: '/access/staff',
  auditLogs: '/access/audit-logs',
} as const;

/** A store's page; `tab` opens a section (overview, zone, delivery, staff). */
export const storePath = (id: string, tab?: string) =>
  `${paths.stores}/${encodeURIComponent(id)}${tab ? `?tab=${tab}` : ''}`;

/** A product's workspace; `tab` opens a tab (overview, analytics, inventory, pricing, intelligence, information). */
export const productPath = (id: string, tab?: string) =>
  `${paths.products}/${encodeURIComponent(id)}${tab ? `?tab=${tab}` : ''}`;

/** A food's workspace; `tab` opens a tab (overview, products, stock, forecasting, details, meals). */
export const foodPath = (id: string, tab?: string) =>
  `${paths.foods}/${encodeURIComponent(id)}${tab ? `?tab=${tab}` : ''}`;
