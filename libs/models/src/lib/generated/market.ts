export interface paths {
    "/v1/admin/market/commodities": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Market commodities with the newest month held per region and level */
        get: operations["MarketDataAdmin_listCommodities"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/mappings": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Source name mappings, newest first; filter by status to review proposals */
        get: operations["MarketDataAdmin_listMappings"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/mappings/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Confirm a mapping to a commodity and unit size, or ignore it */
        patch: operations["MarketDataAdmin_updateMapping"];
        trace?: never;
    };
    "/v1/admin/market/mappings/auto-confirm": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Confirm clean PROPOSED mappings by rule (AUTO_RULE_V1). A dry run, the default, only reports */
        post: operations["MarketDataAdmin_autoConfirm"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/mappings/auto-confirm/revert": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Send rule-confirmed mappings back to PROPOSED and stop the rule confirming them again */
        post: operations["MarketDataAdmin_revertAutoConfirm"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/forecasts": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Newest published price ranges per series, with the winning model and its back-test accuracy */
        get: operations["MarketForecastsAdmin_listForecasts"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/freshness": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Per source: newest ingestion run, newest loaded run and newest price month; plus the newest forecast run */
        get: operations["MarketForecastsAdmin_freshness"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/supply": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Newest supply and availability class per commodity, with the rainfall factors and the back-test gate behind it */
        get: operations["MarketSupplyAdmin_list"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/crop-calendar": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Crop calendar entries, newest first; filter by status to review proposals */
        get: operations["CropCalendarAdmin_list"];
        put?: never;
        /** Propose planting, harvest, peak and lean months for a commodity in a state */
        post: operations["CropCalendarAdmin_propose"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/crop-calendar/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Change an entry. The entry returns to PROPOSED and needs approving again */
        patch: operations["CropCalendarAdmin_update"];
        trace?: never;
    };
    "/v1/admin/market/crop-calendar/approve-seeded": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Approve all entries seeded from public sources that nobody has edited */
        post: operations["CropCalendarAdmin_approveSeeded"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/crop-calendar/{id}/approve": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Approve an entry so the supply model reads it */
        post: operations["CropCalendarAdmin_approve"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/v1/admin/market/crop-calendar/{id}/retire": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /** Retire an entry so the supply model stops reading it */
        post: operations["CropCalendarAdmin_retire"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        MarketCommodityPageEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["MarketCommodity"][];
            meta: components["schemas"]["PaginationMeta"];
        };
        MarketCommodity: {
            /**
             * Format: uuid
             * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
             */
            id: string;
            code: string;
            name: string;
            category: string;
            displayUnit: string;
            storable: boolean;
            shelfLifeDays: number | null;
            /** @enum {string} */
            status: "ACTIVE" | "INACTIVE";
            latest: components["schemas"]["MarketLatestPrice"][];
        };
        MarketLatestPrice: {
            regionCode: string;
            /** @enum {string} */
            level: "RETAIL" | "WHOLESALE" | "FARMGATE";
            month: string;
            priceKoboPerKg: number;
            observations: number;
        };
        PaginationMeta: {
            /** @example /v1/orders */
            path: string;
            /** @example 20 */
            perPage: number;
            nextCursor: string | null;
            prevCursor: string | null;
        };
        ErrorEnvelope: {
            /** @enum {boolean} */
            status: false;
            /** @example 422 */
            statusCode: number;
            /**
             * @description Developer text; clients render copy from `code` + `params`
             * @example The request is invalid
             */
            message: string;
            /**
             * @description Stable machine-readable code
             * @example VALIDATION_FAILED
             */
            code: string;
            /**
             * @description Field errors keyed by dotted path (`_root` for the whole input); `{}` when not a validation error
             * @example {
             *       "firstName": [
             *         "Too small: expected string to have >=1 characters"
             *       ],
             *       "email": [
             *         "Invalid email address"
             *       ]
             *     }
             */
            errors: {
                [key: string]: string[];
            };
            params?: {
                [key: string]: unknown;
            };
            traceId?: string;
        };
        MarketMappingPageEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["MarketMapping"][];
            meta: components["schemas"]["PaginationMeta"];
        };
        MarketMapping: {
            /**
             * Format: uuid
             * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
             */
            id: string;
            sourceCode: string;
            externalCommodity: string;
            externalUnit: string;
            /** @enum {string} */
            priceType: "RETAIL" | "WHOLESALE" | "FARMGATE";
            /** @enum {string} */
            status: "PROPOSED" | "CONFIRMED" | "IGNORED";
            baseQtyPerUnit: number | null;
            kgPerUnit: string | null;
            commodity: {
                /**
                 * Format: uuid
                 * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
                 */
                id: string;
                code: string;
                name: string;
            } | null;
            /** @enum {string|null} */
            confirmationBasis: "MANUAL" | "SEED" | "AUTO_RULE_V1" | null;
            confirmedBy: string | null;
            /** Format: date-time */
            confirmedAt: string | null;
            autoReview: {
                [key: string]: unknown;
            } | null;
            autoConfirmBlocked: boolean;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        UpdateMarketMappingBody: {
            /** @enum {string} */
            status: "CONFIRMED" | "IGNORED";
            /**
             * Format: uuid
             * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
             */
            commodityId?: string;
            kgPerUnit?: string;
        };
        MarketMappingEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["MarketMapping"];
        };
        AutoConfirmMarketMappingsBody: {
            sourceCode?: string;
            /** @default true */
            dryRun: boolean;
        };
        AutoConfirmMarketMappingsResultEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["AutoConfirmMarketMappingsResult"];
        };
        AutoConfirmMarketMappingsResult: {
            dryRun: boolean;
            rule: string;
            rulesVersion: string;
            evaluated: number;
            confirmed: number;
            queued: number;
            reasonCounts: {
                [key: string]: number;
            };
            items: {
                /**
                 * Format: uuid
                 * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
                 */
                id: string;
                sourceCode: string;
                externalCommodity: string;
                externalUnit: string;
                /** @enum {string} */
                priceType: "RETAIL" | "WHOLESALE" | "FARMGATE";
                /** @enum {string} */
                decision: "CONFIRM" | "QUEUE";
                commodityCode: string | null;
                baseQtyPerUnit: number | null;
                score: number;
                reasons: string[];
            }[];
        };
        RevertAutoConfirmBody: {
            ids?: string[];
            sourceCode?: string;
            /** Format: date-time */
            confirmedSince?: string;
            /** @default true */
            dryRun: boolean;
        };
        RevertAutoConfirmResultEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["RevertAutoConfirmResult"];
        };
        RevertAutoConfirmResult: {
            dryRun: boolean;
            reverted: number;
            ids: string[];
        };
        MarketForecastSeriesPageEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["MarketForecastSeries"][];
            meta: components["schemas"]["PaginationMeta"];
        };
        MarketForecastSeries: {
            commodityCode: string;
            commodityName: string;
            displayUnit: string;
            regionCode: string;
            sourceCode: string;
            /** @enum {string} */
            level: "RETAIL" | "WHOLESALE" | "FARMGATE";
            generatedForMonth: string;
            horizons: components["schemas"]["MarketForecastHorizon"][];
        };
        MarketForecastHorizon: {
            horizonMonths: number;
            targetMonth: string;
            p10KoboPerKg: number;
            p50KoboPerKg: number;
            p90KoboPerKg: number;
            rangeWidthBps: number;
            model: string;
            modelVersion: string;
            showDirection: boolean;
            accuracy: components["schemas"]["MarketForecastAccuracy"] | null;
        };
        MarketForecastAccuracy: {
            mapeBps: number;
            coverageBps: number | null;
            directionHitBps: number | null;
            baseUpBps: number;
            n: number;
            windowFrom: string;
            windowTo: string;
        };
        MarketFreshnessEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["MarketFreshness"];
        };
        MarketFreshness: {
            sources: components["schemas"]["MarketSourceFreshness"][];
            /** @enum {string|null} */
            lastForecastRunStatus: "RUNNING" | "SUCCEEDED" | "FAILED" | null;
            /** Format: date-time */
            lastForecastRunAt: string | null;
            /** Format: date-time */
            lastForecastSuccessAt: string | null;
        };
        MarketSourceFreshness: {
            sourceCode: string;
            sourceName: string;
            /** @enum {string|null} */
            lastRunStatus: "RUNNING" | "SUCCEEDED" | "FAILED" | "PARTIAL" | "SKIPPED" | null;
            /** Format: date-time */
            lastRunAt: string | null;
            rowsRead: number | null;
            rowsWritten: number | null;
            rowsUnmapped: number | null;
            /** Format: date-time */
            lastLoadedAt: string | null;
            newestPriceMonth: string | null;
            lastError: string | null;
        };
        SupplyAssessmentListEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["SupplyAssessment"][];
        };
        SupplyAssessment: {
            commodityCode: string;
            commodityName: string;
            asOfMonth: string;
            cropYear: number | null;
            /** @enum {string} */
            supplyClass: "LOW_RISK" | "NORMAL" | "HIGH_RISK" | "INSUFFICIENT_EVIDENCE";
            reason: string;
            factors: components["schemas"]["SupplyFactor"][];
            gate: components["schemas"]["SupplyGate"] | null;
            calendarConfidence: string[];
            states: string[];
            priceBasis: string | null;
            modelVersion: string;
            /** Format: date-time */
            createdAt: string;
        };
        SupplyFactor: {
            name: string;
            value: number;
            unit: string;
            /** @enum {string} */
            role: "used" | "context" | "watch";
            note: string | null;
            states: string[];
            cropYear: number | null;
            lowCut: number | null;
            highCut: number | null;
        };
        SupplyGate: {
            live: boolean;
            reason: string;
            nTest: number;
            wins: number;
            cropYears: number;
            maeBaseline: number | null;
            maeRainfall: number | null;
            slope: number | null;
        };
        CropCalendarEntryPageEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["CropCalendarEntry"][];
            meta: components["schemas"]["PaginationMeta"];
        };
        CropCalendarGroupPageEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["CropCalendarGroup"][];
            meta: components["schemas"]["PaginationMeta"];
        };
        CropCalendarGroup: {
            title: string;
            entries: number;
            foods: number;
            states: number;
            statusCounts: {
                proposed: number;
                approved: number;
                retired: number;
            };
            consensus: {
                plantingMonths: number[];
                harvestMonths: number[];
                peakHarvestMonths: number[];
                leanMonths: number[];
            };
        };
        CropCalendarEntry: {
            /**
             * Format: uuid
             * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
             */
            id: string;
            commodity: {
                /**
                 * Format: uuid
                 * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
                 */
                id: string;
                code: string;
                name: string;
            };
            state: string;
            /** @enum {string} */
            season: "MAIN" | "SECOND";
            plantingMonths: number[];
            harvestMonths: number[];
            peakHarvestMonths: number[];
            leanMonths: number[];
            /** @enum {string} */
            confidence: "LOW" | "MEDIUM" | "HIGH";
            sources: string | null;
            basis: string | null;
            /** @enum {string} */
            status: "PROPOSED" | "APPROVED" | "RETIRED";
            /** Format: date-time */
            approvedAt: string | null;
            /** Format: date-time */
            createdAt: string;
            /** Format: date-time */
            updatedAt: string;
        };
        ProposeCropCalendarBody: {
            /**
             * Format: uuid
             * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
             */
            commodityId: string;
            /** @enum {string} */
            state: "Abia" | "Adamawa" | "Akwa Ibom" | "Anambra" | "Bauchi" | "Bayelsa" | "Benue" | "Borno" | "Cross River" | "Delta" | "Ebonyi" | "Edo" | "Ekiti" | "Enugu" | "FCT" | "Gombe" | "Imo" | "Jigawa" | "Kaduna" | "Kano" | "Katsina" | "Kebbi" | "Kogi" | "Kwara" | "Lagos" | "Nasarawa" | "Niger" | "Ogun" | "Ondo" | "Osun" | "Oyo" | "Plateau" | "Rivers" | "Sokoto" | "Taraba" | "Yobe" | "Zamfara";
            /**
             * @default MAIN
             * @enum {string}
             */
            season: "MAIN" | "SECOND";
            /** @default [] */
            plantingMonths: number[];
            /** @default [] */
            harvestMonths: number[];
            /** @default [] */
            peakHarvestMonths: number[];
            /** @default [] */
            leanMonths: number[];
            /**
             * @default LOW
             * @enum {string}
             */
            confidence: "LOW" | "MEDIUM" | "HIGH";
            sources?: string;
            basis?: string;
        };
        CropCalendarEntryEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["CropCalendarEntry"];
        };
        UpdateCropCalendarBody: {
            plantingMonths?: number[];
            harvestMonths?: number[];
            peakHarvestMonths?: number[];
            leanMonths?: number[];
            /** @enum {string} */
            confidence?: "LOW" | "MEDIUM" | "HIGH";
            sources?: string | null;
            basis?: string | null;
        };
        ApproveSeededCropCalendarResultEnvelope: {
            /** @enum {boolean} */
            status: true;
            /** @example 200 */
            statusCode: number;
            /** @example Success */
            message: string;
            data: components["schemas"]["ApproveSeededCropCalendarResult"];
        };
        ApproveSeededCropCalendarResult: {
            approved: number;
            skipped: {
                /**
                 * Format: uuid
                 * @example 01929b7a-3c3e-7c4a-9f1e-6b2f1c9d8e7a
                 */
                id: string;
                reason: string;
            }[];
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    MarketDataAdmin_listCommodities: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "ACTIVE" | "INACTIVE";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketCommodityPageEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketDataAdmin_listMappings: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "PROPOSED" | "CONFIRMED" | "IGNORED";
                basis?: "MANUAL" | "SEED" | "AUTO_RULE_V1";
                sourceCode?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketMappingPageEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketDataAdmin_updateMapping: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateMarketMappingBody"];
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketMappingEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketDataAdmin_autoConfirm: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["AutoConfirmMarketMappingsBody"];
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AutoConfirmMarketMappingsResultEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketDataAdmin_revertAutoConfirm: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RevertAutoConfirmBody"];
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RevertAutoConfirmResultEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketForecastsAdmin_listForecasts: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                commodityCode?: string;
                regionCode?: string;
                level?: "RETAIL" | "WHOLESALE" | "FARMGATE";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketForecastSeriesPageEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketForecastsAdmin_freshness: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["MarketFreshnessEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    MarketSupplyAdmin_list: {
        parameters: {
            query?: {
                commodityCode?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SupplyAssessmentListEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_list: {
        parameters: {
            query?: {
                limit?: number;
                cursor?: string;
                status?: "PROPOSED" | "APPROVED" | "RETIRED";
                commodityCode?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CropCalendarEntryPageEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_propose: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ProposeCropCalendarBody"];
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CropCalendarEntryEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_update: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateCropCalendarBody"];
            };
        };
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CropCalendarEntryEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_approveSeeded: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApproveSeededCropCalendarResultEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_approve: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CropCalendarEntryEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
    CropCalendarAdmin_retire: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Success */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["CropCalendarEntryEnvelope"];
                };
            };
            /** @description Client error */
            "4XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
            /** @description Server error */
            "5XX": {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ErrorEnvelope"];
                };
            };
        };
    };
}
type FlattenedDeepRequired<T> = {
    [K in keyof T]-?: FlattenedDeepRequired<T[K] extends unknown[] | undefined | null ? Extract<T[K], unknown[]>[number] : T[K]>;
};
type ReadonlyArray<T> = [
    Exclude<T, undefined>
] extends [
    unknown[]
] ? Readonly<Exclude<T, undefined>> : Readonly<Exclude<T, undefined>[]>;
export const pathsV1AdminMarketCommoditiesGetParametersQueryStatusValues: ReadonlyArray<FlattenedDeepRequired<paths>["/v1/admin/market/commodities"]["get"]["parameters"]["query"]["status"]> = ["ACTIVE", "INACTIVE"];
export const pathsV1AdminMarketMappingsGetParametersQueryStatusValues: ReadonlyArray<FlattenedDeepRequired<paths>["/v1/admin/market/mappings"]["get"]["parameters"]["query"]["status"]> = ["PROPOSED", "CONFIRMED", "IGNORED"];
export const pathsV1AdminMarketMappingsGetParametersQueryBasisValues: ReadonlyArray<FlattenedDeepRequired<paths>["/v1/admin/market/mappings"]["get"]["parameters"]["query"]["basis"]> = ["MANUAL", "SEED", "AUTO_RULE_V1"];
export const pathsV1AdminMarketForecastsGetParametersQueryLevelValues: ReadonlyArray<FlattenedDeepRequired<paths>["/v1/admin/market/forecasts"]["get"]["parameters"]["query"]["level"]> = ["RETAIL", "WHOLESALE", "FARMGATE"];
export const pathsV1AdminMarketCropCalendarGetParametersQueryStatusValues: ReadonlyArray<FlattenedDeepRequired<paths>["/v1/admin/market/crop-calendar"]["get"]["parameters"]["query"]["status"]> = ["PROPOSED", "APPROVED", "RETIRED"];
export const marketCommodityStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketCommodity"]["status"]> = ["ACTIVE", "INACTIVE"];
export const marketLatestPriceLevelValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketLatestPrice"]["level"]> = ["RETAIL", "WHOLESALE", "FARMGATE"];
export const marketMappingPriceTypeValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketMapping"]["priceType"]> = ["RETAIL", "WHOLESALE", "FARMGATE"];
export const marketMappingStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketMapping"]["status"]> = ["PROPOSED", "CONFIRMED", "IGNORED"];
export const marketMappingConfirmationBasisValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketMapping"]["confirmationBasis"]> = ["MANUAL", "SEED", "AUTO_RULE_V1"];
export const updateMarketMappingBodyStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["UpdateMarketMappingBody"]["status"]> = ["CONFIRMED", "IGNORED"];
export const autoConfirmMarketMappingsResultItemsPriceTypeValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["AutoConfirmMarketMappingsResult"]["items"]["priceType"]> = ["RETAIL", "WHOLESALE", "FARMGATE"];
export const autoConfirmMarketMappingsResultItemsDecisionValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["AutoConfirmMarketMappingsResult"]["items"]["decision"]> = ["CONFIRM", "QUEUE"];
export const marketForecastSeriesLevelValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketForecastSeries"]["level"]> = ["RETAIL", "WHOLESALE", "FARMGATE"];
export const marketFreshnessLastForecastRunStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketFreshness"]["lastForecastRunStatus"]> = ["RUNNING", "SUCCEEDED", "FAILED"];
export const marketSourceFreshnessLastRunStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["MarketSourceFreshness"]["lastRunStatus"]> = ["RUNNING", "SUCCEEDED", "FAILED", "PARTIAL", "SKIPPED"];
export const supplyAssessmentSupplyClassValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["SupplyAssessment"]["supplyClass"]> = ["LOW_RISK", "NORMAL", "HIGH_RISK", "INSUFFICIENT_EVIDENCE"];
export const supplyFactorRoleValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["SupplyFactor"]["role"]> = ["used", "context"];
export const cropCalendarEntrySeasonValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["CropCalendarEntry"]["season"]> = ["MAIN", "SECOND"];
export const cropCalendarEntryConfidenceValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["CropCalendarEntry"]["confidence"]> = ["LOW", "MEDIUM", "HIGH"];
export const cropCalendarEntryStatusValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["CropCalendarEntry"]["status"]> = ["PROPOSED", "APPROVED", "RETIRED"];
export const proposeCropCalendarBodyStateValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["ProposeCropCalendarBody"]["state"]> = ["Abia", "Adamawa", "Akwa Ibom", "Anambra", "Bauchi", "Bayelsa", "Benue", "Borno", "Cross River", "Delta", "Ebonyi", "Edo", "Ekiti", "Enugu", "FCT", "Gombe", "Imo", "Jigawa", "Kaduna", "Kano", "Katsina", "Kebbi", "Kogi", "Kwara", "Lagos", "Nasarawa", "Niger", "Ogun", "Ondo", "Osun", "Oyo", "Plateau", "Rivers", "Sokoto", "Taraba", "Yobe", "Zamfara"];
export const proposeCropCalendarBodySeasonValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["ProposeCropCalendarBody"]["season"]> = ["MAIN", "SECOND"];
export const proposeCropCalendarBodyConfidenceValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["ProposeCropCalendarBody"]["confidence"]> = ["LOW", "MEDIUM", "HIGH"];
export const updateCropCalendarBodyConfidenceValues: ReadonlyArray<FlattenedDeepRequired<components>["schemas"]["UpdateCropCalendarBody"]["confidence"]> = ["LOW", "MEDIUM", "HIGH"];
