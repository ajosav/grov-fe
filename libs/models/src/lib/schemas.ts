import type {components, paths} from './generated/api';
import type {components as MarketComponents} from './generated/market';

type MarketSchemas = MarketComponents['schemas'];
type Schemas = components['schemas'];

/** JSON request body of an operation, e.g. `RequestBody<'/v1/auth/login', 'post'>`. */
export type RequestBody<P extends keyof paths, M extends keyof paths[P]> = paths[P][M] extends {
  requestBody?: {content: {'application/json': infer B}};
}
  ? B
  : never;

// Identity and access
export type Me = Schemas['Me'];
export type Access = Schemas['Access'];
export type AdminAccess = NonNullable<Access['admin']>;
export type AuthUser = Schemas['AuthUser'];
export type AuthResponse = Schemas['AuthResponse'];
export type NextStep = Schemas['NextStep'];
export type CodeVerifyResponse = Schemas['CodeVerifyResponse'];
export type OtpChallengeSummary = Schemas['OtpChallengeSummary'];
export type ProviderNonce = Schemas['ProviderNonce'];
export type ResetLinkCheck = Schemas['ResetLinkCheck'];
export type ForgotPasswordAccepted = Schemas['ForgotPasswordAccepted'];
export type SessionSummary = Schemas['Session'];
export type ClientConfig = Schemas['ClientConfig'];

// Admin access
export type Permission = Schemas['Permission'];
export type PermissionGroup = Schemas['PermissionGroup'];
export type Role = Schemas['Role'];
export type MyStores = Schemas['MyStores'];
export type ProductListing = Schemas['ProductListing'];
export type AdminStoreOption = Schemas['AdminStoreOption'];

// Staff and invites (doc 32)
export type StaffMember = Schemas['StaffMember'];
export type StaffRole = Schemas['StaffRole'];
export type StaffStatus = StaffMember['status'];
export type AdminInvite = Schemas['AdminInvite'];
export type AdminInviteStatus = AdminInvite['status'];
export type InviteCheck = Schemas['InviteCheck'];

// Stores and cities (ADR 0001)
export type AdminStore = Schemas['AdminStore'];
export type AdminStoreDetail = Schemas['AdminStoreDetail'];
export type StoreStatus = AdminStore['status'];
export type AdminCity = Schemas['AdminCity'];
export type CityStatus = AdminCity['status'];
export type CitySummary = Schemas['CitySummary'];
export type Pin = Schemas['Pin'];
export type GeoJsonMultiPolygon = Schemas['GeoJsonMultiPolygon'];
export type DeliveryConfig = Schemas['DeliveryConfig'];
export type DeliveryConfigPatch = Schemas['DeliveryConfigPatch'];
export type EffectiveDeliveryConfig = Schemas['EffectiveDeliveryConfig'];
export type DeliveryConfigSource = EffectiveDeliveryConfig['sources']['deliveryDays'];
export type AdminCoverage = Schemas['AdminCoverage'];

// Catalogue: products, sizes, prep options, categories (ADR 0001 §4)
export type Product = Schemas['Product'];
export type ProductSummary = Schemas['ProductSummary'];

// Store listings: which products a store sells
export type StoreListing = Schemas['StoreListing'];
export type PutListingBody = RequestBody<'/v1/admin/store/products/{productId}', 'put'>;
export type CopyListingsResult = Schemas['CopyListingsResult'];
export type PriceMarkup = Schemas['PriceMarkup'];
export type PriceMarkupValue = Schemas['PriceMarkupValue'];
export type ProductSize = Schemas['ProductSize'];
export type ProductPrepOption = Schemas['ProductPrepOption'];
export type SizeSellMode = ProductSize['sellMode'];
export type PrepPriceMode = ProductPrepOption['priceMode'];
export type Category = Schemas['Category'];
export type CategoryTint = Category['tintKey'];
export type Allergen = Schemas['Allergen'];

// Foods (doc 17): the repository products are made from
export type Food = Omit<Schemas['FoodCatalogueItem'], 'productCount' | 'commodity'>;
export type FoodDetail = Schemas['FoodDetail'];
export type FoodCatalogueItem = Schemas['FoodCatalogueItem'];
export type FoodReadiness = Schemas['FoodReadiness'];
export type FoodSeasonStatus = Food['seasonStatus'];
export type FoodGroup = Food['foodGroup'];
export type FoodAvailability = Schemas['FoodAvailability'];
export type CommodityProfile = Schemas['CommodityProfile'];
export type CommodityResponse = Schemas['CommodityResponse'];
export type ProductWithoutFood = Schemas['ProductWithoutFood'];
export type Unit = Schemas['Unit'];
export type CreateFoodBody = RequestBody<'/v1/admin/foods', 'post'>;
export type UpdateFoodBody = RequestBody<'/v1/admin/foods/{foodId}', 'patch'>;
export type CheckFoodAllergensBody = RequestBody<'/v1/admin/foods/{foodId}/allergens', 'put'>;
export type ReplaceFoodUnitsBody = RequestBody<'/v1/admin/foods/{foodId}/units', 'put'>;
export type ReplaceFoodSubstitutesBody = RequestBody<'/v1/admin/foods/{foodId}/substitutes', 'put'>;
export type SetFoodAvailabilityBody = RequestBody<'/v1/admin/foods/{foodId}/availability', 'put'>;
export type ProposeCommodityBody = RequestBody<'/v1/admin/foods/{foodId}/commodity', 'put'>;
export type FoodStatus = Food['status'];
export type FoodProduct = Schemas['FoodProduct'];
export type FoodSeasonEntry = Schemas['FoodSeasonEntry'];
export type FoodSeasonSummary = Schemas['FoodSeasonSummary'];
// Food analytics: linked products' sales, stock and plan demand rolled up to the food
export type FoodPortfolioRow = Schemas['FoodPortfolioRow'];
export type FoodPortfolioPage = Schemas['FoodPortfolioPage'];
export type FoodPortfolioSummary = Schemas['FoodPortfolioSummary'];
export type FoodSetupGap = Schemas['FoodSetupGap'];
export type FoodPerformance = Schemas['FoodPerformance'];
export type FoodProductPerformance = Schemas['FoodProductPerformance'];
export type FoodStorePerformance = Schemas['FoodStorePerformance'];
export type StoredFile = Schemas['StoredFile'];
export type FileUrl = Schemas['FileUrl'];

// Request bodies
export type LoginBody = RequestBody<'/v1/auth/login', 'post'>;
export type CodeRequestBody = RequestBody<'/v1/auth/code/request', 'post'>;
export type CodeVerifyBody = RequestBody<'/v1/auth/code/verify', 'post'>;
export type CodeCompleteBody = RequestBody<'/v1/auth/code/complete', 'post'>;
export type PhoneCompleteBody = RequestBody<'/v1/auth/phone/complete', 'post'>;
export type ForgotPasswordBody = RequestBody<'/v1/auth/password/forgot', 'post'>;
export type ResetPasswordBody = RequestBody<'/v1/auth/password/reset', 'post'>;
export type UpdateMeBody = RequestBody<'/v1/me', 'patch'>;
export type ConsentBody = RequestBody<'/v1/me/consents', 'post'>;
export type CreateRoleBody = RequestBody<'/v1/admin/roles', 'post'>;
export type SetActiveStoreBody = RequestBody<'/v1/admin/active-store', 'put'>;
export type CreateStoreBody = RequestBody<'/v1/admin/stores', 'post'>;
export type UpdateStoreBody = RequestBody<'/v1/admin/stores/{storeId}', 'patch'>;
export type SetDeliveryZoneBody = RequestBody<'/v1/admin/stores/{storeId}/delivery-zone', 'put'>;
export type CoverageCheckBody = RequestBody<'/v1/admin/stores/coverage-check', 'post'>;
export type CreateCityBody = RequestBody<'/v1/admin/cities', 'post'>;
export type UpdateCityBody = RequestBody<'/v1/admin/cities/{cityId}', 'patch'>;
export type UpdateRoleBody = RequestBody<'/v1/admin/roles/{roleId}', 'patch'>;
export type UpdateStaffAccessBody = Schemas['UpdateStaffAccess'];
export type CreateInviteBody = Schemas['CreateAdminInvite'];
export type PasswordInviteAcceptBody = Schemas['PasswordInviteAccept'];
export type CreateProductBody = RequestBody<'/v1/admin/products', 'post'>;
export type UpdateProductBody = RequestBody<'/v1/admin/products/{productId}', 'patch'>;
export type ReplaceSizesBody = RequestBody<'/v1/admin/products/{productId}/sizes', 'put'>;
export type SizeInput = ReplaceSizesBody['sizes'][number];
export type ReplacePrepOptionsBody = RequestBody<
  '/v1/admin/products/{productId}/prep-options',
  'put'
>;
export type PrepOptionInput = ReplacePrepOptionsBody['prepOptions'][number];
export type ProductAvailability = NonNullable<CreateProductBody['availability']>;
export type CreateCategoryBody = RequestBody<'/v1/admin/categories', 'post'>;
export type UpdateCategoryBody = RequestBody<'/v1/admin/categories/{categoryId}', 'patch'>;
export type DeviceInput = CodeVerifyBody['device'];

export type CatalogueRow = Schemas['CatalogueRow'];
export type CatalogueSummary = Schemas['CatalogueSummary'];
export type CataloguePage = Schemas['CataloguePage'];
export type CatalogueAnalytics = Schemas['CatalogueAnalytics'];
export type ComparedMetric = Schemas['ComparedMetric'];
export type AnalyticsPeriod = Schemas['AnalyticsPeriod'];
export type StockState = Schemas['StockState'];
export type OrderStats = Schemas['OrderStats'];
export type OrderItemType = Schemas['OrderItemType'];
export type OrderRevenueSource = Schemas['OrderRevenueSource'];
export type OrderBucket = Schemas['OrderBucket'];
export type OrderPattern = Schemas['OrderPattern'];
export type ProductPerformance = Schemas['ProductPerformance'];
export type PerformancePoint = Schemas['PerformancePoint'];
export type StorePerformance = Schemas['StorePerformance'];
export type ProductStock = Schemas['ProductStock'];
export type ProductStoreStock = Schemas['ProductStoreStock'];
export type ProductStockMovement = Schemas['ProductStockMovement'];
export type StockRow = Schemas['StockRow'];
export type StockOverviewRow = Schemas['StockOverviewRow'];
export type StockOverviewPage = Schemas['StockOverviewPage'];
export type StockSummary = Schemas['StockSummary'];
export type StockMovement = Schemas['StockMovement'];
export type StockMovementKind = StockMovement['kind'];
export type RestockStatus = Schemas['RestockStatus'];
export type RestockSignal = Schemas['RestockSignal'];
export type StockSettingsBody = RequestBody<'/v1/admin/store/stock/{productId}', 'patch'>;

// Inventory: locations, batches, goods received, transfers, counts, suppliers
type Inventory = '/v1/admin/store/inventory';
export type InventoryLocation = Schemas['InventoryLocation'];
export type InventoryLocationKind = InventoryLocation['kind'];
export type TemperatureClass = InventoryLocation['temperatureClass'];
export type InventoryBatch = Schemas['InventoryBatch'];
export type InventoryBatchDetail = Schemas['InventoryBatchDetail'];
export type BatchBalance = Schemas['BatchBalance'];
export type StockBalanceStatus = BatchBalance['status'];
export type LedgerResult = Schemas['LedgerResult'];
export type StockAlert = Schemas['StockAlert'];
export type StockTransferSummary = Schemas['StockTransferSummary'];
export type StockTransfer = Schemas['StockTransfer'];
export type StockTransferLine = Schemas['StockTransferLine'];
export type TransferStatus = StockTransfer['status'];
export type StockCountSummary = Schemas['StockCountSummary'];
export type StockCount = Schemas['StockCount'];
export type StockCountLine = Schemas['StockCountLine'];
export type CountStatus = StockCount['status'];
export type Money = Schemas['Money'];
export type Supplier = Schemas['Supplier'];
export type SupplierFarm = Schemas['SupplierFarm'];
export type GrnSummary = Schemas['GrnSummary'];
export type GoodsReceivedNote = Schemas['GoodsReceivedNote'];
export type GrnLine = Schemas['GrnLine'];
export type GrnCharge = Schemas['GrnCharge'];
export type GrnStatus = GoodsReceivedNote['status'];
export type LandedCostKind = GrnCharge['kind'];
/**
 * Batch corrections (`POST/GET /v1/admin/store/inventory/batches/{id}/corrections`).
 * Hand-written until the OpenAPI types are regenerated from the backend.
 */
export interface CorrectBatchBody {
  reason: string;
  /** `null` clears the date; leave it out to keep it. */
  expiresOn?: string | null;
  harvestedOn?: string | null;
  /** The corrected total received, in the base unit. */
  qtyReceived?: string;
  /** The corrected purchase cost of the whole batch, whole kobo. */
  purchaseCostKobo?: number;
  /** Where the quantity difference sits. */
  locationId?: string;
  status?: Exclude<StockBalanceStatus, 'IN_TRANSIT'>;
}
export interface BatchCorrection {
  id: string;
  batchId: string;
  reason: string;
  actorId: string;
  actorName: string | null;
  createdAt: string;
  changes: {
    expiresOn?: {from: string | null; to: string | null};
    harvestedOn?: {from: string | null; to: string | null};
    qty?: {from: string; to: string};
    /** Absent without `stock.cost.read`. */
    purchaseCostKobo?: {from: number; to: number};
  };
}
export type CreateLocationBody = RequestBody<`${Inventory}/locations`, 'post'>;
export type UpdateLocationBody = RequestBody<`${Inventory}/locations/{id}`, 'patch'>;
export type StatusMoveBody = RequestBody<`${Inventory}/status-moves`, 'post'>;
export type WriteOffBody = RequestBody<`${Inventory}/write-offs`, 'post'>;
export type CreateTransferBody = RequestBody<`${Inventory}/transfers`, 'post'>;
export type DepartTransferBody = RequestBody<`${Inventory}/transfers/{id}/depart`, 'post'>;
export type ReceiveTransferBody = RequestBody<`${Inventory}/transfers/{id}/receive`, 'post'>;
export type VerifyTransferBody = RequestBody<`${Inventory}/transfers/{id}/verify`, 'post'>;
export type CompleteTransferBody = RequestBody<`${Inventory}/transfers/{id}/complete`, 'post'>;
export type CreateCountBody = RequestBody<`${Inventory}/counts`, 'post'>;
export type CountLinesBody = RequestBody<`${Inventory}/counts/{id}/lines`, 'put'>;
export type RejectCountBody = RequestBody<`${Inventory}/counts/{id}/reject`, 'post'>;
export type CreateSupplierBody = RequestBody<'/v1/admin/suppliers', 'post'>;
export type UpdateSupplierBody = RequestBody<'/v1/admin/suppliers/{id}', 'patch'>;
export type CreateFarmBody = RequestBody<'/v1/admin/suppliers/{id}/farms', 'post'>;
export type CreateGrnBody = RequestBody<'/v1/admin/store/procurement/grns', 'post'>;
export type UpdateGrnBody = RequestBody<'/v1/admin/store/procurement/grns/{id}', 'patch'>;
export type GrnChargeBody = RequestBody<'/v1/admin/store/procurement/grns/{id}/charges', 'post'>;
export type ProductPricing = Schemas['ProductPricing'];
export type SizePricing = Schemas['SizePricing'];
export type StorePrice = Schemas['StorePrice'];
export type PriceHistoryPoint = Schemas['PriceHistoryPoint'];
export type ActivityItem = Schemas['ActivityItem'];
export type FieldChange = Schemas['FieldChange'];
export type ImportJob = Schemas['Import'];
export type CreateImportBody = RequestBody<'/v1/admin/imports', 'post'> & {
  /** For store-scoped kinds such as `procurement.stock-receipts`. */
  storeId?: string;
};
export type AuditLogItem = Schemas['AuditLogItem'];
export type AuditLogDetail = Schemas['AuditLogDetail'];
export type AuditSubject = Schemas['AuditSubject'];
export type AuditActor = Schemas['AuditActor'];
export type AuditStats = Schemas['AuditStats'];
export type AuditMetric = Schemas['AuditMetric'];
export type AuditSeriesPoint = Schemas['AuditSeriesPoint'];
export type AuditBreakdownRow = Schemas['AuditBreakdownRow'];
export type AuditFacets = Schemas['AuditFacets'];
export type AuditFieldChange = Schemas['AuditFieldChange'];
export type AuditActionKind = AuditLogItem['kind'];
export type AssistantUsageList = Schemas['AssistantUsageList'];
export type AssistantUsageDetails = Schemas['AssistantUsageDetails'];
export type AssistantSessionSnapshot = Schemas['AssistantSessionSnapshot'];
export type AssistantConversationSummary =
  Schemas['AssistantConversationListEnvelope']['data'][number];
export type AssistantConversation = Schemas['AssistantConversation'];
export type AssistantConversationMessage = AssistantConversation['messages'][number];
export type AssistantSocketTicket = Schemas['AssistantSocketTicket'];
export type CreateAssistantSessionRequest = Schemas['CreateAssistantSessionRequest'];
export type AssistantAdminScreenLink = Schemas['AssistantAdminScreenLink'];
export type AssistantAdminChart = Schemas['AssistantAdminChart'];
export type AssistantAdminDataTable = Schemas['AssistantAdminDataTable'];
export type AssistantAdminKpiCards = Schemas['AssistantAdminKpiCards'];
export type AssistantAdminInsights = Schemas['AssistantAdminInsights'];
export type AssistantActionsEvent = Schemas['AssistantActionsEvent'];
export type AssistantNotice = Schemas['AssistantNotice'];
export type AssistantMessageSegment = Schemas['AssistantMessageSegment'];
export type AssistantStreamEvent = Schemas['AssistantStreamEvent'];
export type AssistantUsageListQuery = NonNullable<
  paths['/v1/admin/assistant/usage']['get']['parameters']['query']
>;
export type AssistantUsageDetailsQuery = NonNullable<
  paths['/v1/admin/assistant/usage/{actorId}']['get']['parameters']['query']
>;

export type SupplyAssessment = MarketSchemas['SupplyAssessment'];
export type CropCalendarEntry = MarketSchemas['CropCalendarEntry'];
export type CropCalendarGroup = MarketSchemas['CropCalendarGroup'];
export type MarketCommodity = MarketSchemas['MarketCommodity'];
export type ApproveSeededCropCalendarResult = MarketSchemas['ApproveSeededCropCalendarResult'];
export type ProposeCropCalendarBody = MarketSchemas['ProposeCropCalendarBody'];
export type UpdateCropCalendarBody = MarketSchemas['UpdateCropCalendarBody'];
export type AutoConfirmMarketMappingsBody = MarketSchemas['AutoConfirmMarketMappingsBody'];
export type AutoConfirmMarketMappingsResult = MarketSchemas['AutoConfirmMarketMappingsResult'];
export type MarketMapping = MarketSchemas['MarketMapping'];
export type UpdateMarketMappingBody = MarketSchemas['UpdateMarketMappingBody'];
export type MarketForecastSeries = MarketSchemas['MarketForecastSeries'];
export type MarketFreshness = MarketSchemas['MarketFreshness'];
// gen:resource:types
