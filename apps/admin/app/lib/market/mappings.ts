import type {MarketMapping} from '@grov/models';

const SOURCE_LABELS: Record<string, string> = {
  WFP_HDX: 'WFP',
  NBS_FPW: 'NBS',
  LASG_TRACKER: 'Lagos tracker',
};

export const sourceFilters = [
  {value: 'ALL', label: 'All sources'},
  {value: 'WFP_HDX', label: 'WFP'},
  {value: 'NBS_FPW', label: 'NBS'},
  {value: 'LASG_TRACKER', label: 'Lagos tracker'},
] as const;

export function sourceLabel(sourceCode: string) {
  return SOURCE_LABELS[sourceCode] ?? sourceCode;
}

/** The server's rule: a positive decimal, at most 6 digits and 3 decimals ("50", "2.6", "0.5"). */
export function isValidKgPerUnit(value: string) {
  if (!/^\d+(\.\d{1,3})?$/.test(value)) return false;
  return value.replace('.', '').length <= 6 && Number(value) > 0;
}

export interface MappingDraft {
  commodityId: string | null;
  kgPerUnit: string;
}

export function draftFromMapping(row: MarketMapping): MappingDraft {
  return {commodityId: row.commodity?.id ?? null, kgPerUnit: row.kgPerUnit ?? ''};
}

/** "2.600" from the API reads as "2.6". */
export function trimKg(kgPerUnit: string) {
  return kgPerUnit.includes('.') ? kgPerUnit.replace(/\.?0+$/, '') : kgPerUnit;
}

export function matchesSearch(row: MarketMapping, query: string) {
  const needle = query.trim().toLowerCase();
  return !needle || row.externalCommodity.toLowerCase().includes(needle);
}

const REASON_LABELS: Record<string, string> = {
  NO_MATCH: 'No matching name',
  NO_FOOD: 'No food for this name yet',
  FOOD_NOT_ACTIVE: 'Food is not active',
  COMMODITY_MISSING: 'Food has no commodity yet',
  COMMODITY_NOT_FOUND: 'Commodity not found',
  LOW_SCORE: 'Name only weakly matches',
  AMBIGUOUS: 'Name fits more than one commodity',
  FORM_MISMATCH: 'Processed form, not the raw food',
  TARGET_TAKEN: 'Another pack size is already confirmed',
  UNIT_COUNT: 'Priced per piece, no weight rule',
  UNIT_UNPARSED: 'Unit text not understood',
  UNIT_NOT_IN_TABLE: 'Unit size not known',
  UNIT_KIND_MISMATCH: 'Unit is weight, food is volume (or the reverse)',
  UNIT_CONFLICTS_TABLE: 'Unit disagrees with the known size',
  UNIT_IMPLAUSIBLE_SIZE: 'Unit size looks wrong',
  UNIT_NBS_UNKNOWN: 'NBS item has no unit size',
  PRICE_NO_EVIDENCE: 'No prices to check against',
  PRICE_NO_REFERENCE: 'No reference price to compare with',
  PRICE_OUT_OF_BAND: 'Price per kg is outside the usual range',
};

/** A queue reason in plain words. Codes may carry a NAME_ prefix; unknown codes read as lowercase words. */
export function reasonLabel(code: string) {
  const known = REASON_LABELS[code] ?? REASON_LABELS[code.replace(/^NAME_/, '')];
  if (known) return known;
  const words = code.replaceAll('_', ' ').toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}
