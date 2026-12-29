import {useEffect, useMemo, useState} from 'react';

import {useSearchParams} from 'react-router';

import {useMarketCommodities, useMarketFreshness} from '@grov/hooks';
import {appConfig, type MarketCommodity, PERMISSIONS} from '@grov/models';
import {errorMessage, PageHeader} from '@grov/shared';
import {
  Alert,
  Button,
  type ColumnDef,
  DataTable,
  Dialog,
  DialogContent,
  DialogTitle,
  EmptyState,
  formatNaira,
  Skeleton,
} from '@grov/ui';

import {ForecastPanel} from '../../components/market/forecast-panel';
import {FreshnessStrip} from '../../components/market/freshness-strip';
import {formatMonth, priceUnit, titleCase} from '../../lib/market/prices';

export const handle = {requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}};
export const meta = () => [{title: 'Prices and forecasts · ' + appConfig.brandName + ' admin'}];

function ForecastButton({commodity}: {commodity: MarketCommodity}) {
  const [, setParams] = useSearchParams();
  return (
    <Button
      size="sm"
      variant="outline"
      aria-haspopup="dialog"
      aria-label={`Show forecast for ${commodity.name}`}
      onClick={() =>
        setParams(
          previous => {
            const next = new URLSearchParams(previous);
            next.set('commodity', commodity.code);
            return next;
          },
          {replace: true}
        )
      }
    >
      View forecast
    </Button>
  );
}

const columns: ColumnDef<MarketCommodity>[] = [
  {
    accessorKey: 'name',
    header: 'Commodity',
    cell: ({row}) => <span className="font-semibold">{row.original.name}</span>,
  },
  {accessorKey: 'category', header: 'Category'},
  {
    id: 'latest',
    header: 'Newest price',
    cell: ({row}) => {
      const c = row.original;
      const unit = priceUnit(c.displayUnit);
      return c.latest.length ? (
        <ul className="grid gap-1.5">
          {c.latest.map(p => (
            <li
              key={p.regionCode + p.level}
              className="grid grid-cols-[8.5rem_auto_1fr] items-baseline gap-x-3 text-body-sm"
            >
              <span className="text-ink-muted">
                {titleCase(p.regionCode)} · {titleCase(p.level)}
              </span>
              <span className="font-semibold tabular">{formatNaira(p.priceKoboPerKg)}</span>
              <span className="text-ink-muted">
                per {unit} · {formatMonth(p.month)} · {p.observations}{' '}
                {p.observations === 1 ? 'observation' : 'observations'}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-ink-muted">No prices yet.</span>
      );
    },
  },
  {
    id: 'forecast',
    header: 'Forecast',
    cell: ({row}) => <ForecastButton commodity={row.original} />,
  },
];

export default function Prices() {
  const [params, setParams] = useSearchParams();
  const selected = params.get('commodity');
  const [query, setQuery] = useState('');
  const freshness = useMarketFreshness();
  const commodities = useMarketCommodities();
  const {hasNextPage, isFetchingNextPage, fetchNextPage} = commodities;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);
  const rows = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return (commodities.data?.pages.flatMap(page => page.data) ?? [])
      .filter(c => !needle || c.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [commodities.data, query]);

  const selectedCommodity = commodities.data?.pages
    .flatMap(page => page.data)
    .find(row => row.code === selected);

  return (
    <>
      <PageHeader
        title="Prices and forecasts"
        description={`What ${appConfig.brandName} holds, how fresh it is, and the range each forecast expects. A forecast is a range checked against past months, not a promise.`}
      />
      {freshness.isPending ? (
        <div role="status" aria-label="Loading data freshness" className="mb-6">
          <Skeleton className="h-24" />
        </div>
      ) : freshness.isError ? (
        <Alert className="mb-6">{errorMessage(freshness.error)}</Alert>
      ) : (
        <FreshnessStrip data={freshness.data} />
      )}
      {commodities.isError ? (
        <Alert>{errorMessage(commodities.error)}</Alert>
      ) : (
        <DataTable
          caption="Commodity prices and forecasts"
          columns={columns}
          data={rows}
          getRowId={row => row.id}
          loading={commodities.isPending}
          loadingMore={commodities.isFetchingNextPage}
          search={{value: query, onChange: setQuery, placeholder: 'Search commodities'}}
          empty={<EmptyState title="No commodities found" />}
          pageSize={10}
        />
      )}
      <Dialog
        open={Boolean(selected)}
        onOpenChange={open => {
          if (!open)
            setParams(
              previous => {
                const next = new URLSearchParams(previous);
                next.delete('commodity');
                return next;
              },
              {replace: true}
            );
        }}
      >
        {selected && (
          <DialogContent layout="side">
            <DialogTitle>{selectedCommodity?.name ?? selected} forecast</DialogTitle>
            <ForecastPanel
              commodityCode={selected}
              runStatus={freshness.data?.lastForecastRunStatus}
              hasPrices={selectedCommodity && selectedCommodity.latest.length > 0}
            />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
