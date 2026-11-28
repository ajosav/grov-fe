const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(costMicroUsd: number | null): string {
  return costMicroUsd === null ? '—' : usd.format(costMicroUsd / 1_000_000);
}
