import {useEffect, useMemo, useState} from 'react';

import {useSearchParams} from 'react-router';

import {useMarketCommodities, useMarketMappings, useUpdateMarketMapping} from '@grov/hooks';
import {appConfig, PERMISSIONS} from '@grov/models';
import {errorMessage, PageHeader, usePermissions} from '@grov/shared';
import {Alert, EmptyState, Input, Segmented, Skeleton, toast} from '@grov/ui';

import {AutoConfirmMappings} from '../../components/market/auto-confirm-mappings';
import {MappingRow} from '../../components/market/mapping-row';
import {
  draftFromMapping,
  type MappingDraft,
  matchesSearch,
  sourceFilters,
} from '../../lib/market/mappings';

export const handle = {requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}};
export const meta = () => [{title: 'Source mappings · ' + appConfig.brandName + ' admin'}];

const statuses = ['PROPOSED', 'CONFIRMED', 'IGNORED'] as const;
const statusLabels = {PROPOSED: 'Proposed', CONFIRMED: 'Confirmed', IGNORED: 'Ignored'} as const;
const statusOptions = statuses.map(value => ({value, label: statusLabels[value]}));
const sourceOptions = sourceFilters.map(({value, label}) => ({value, label}));

export default function Mappings() {
  const [params, setParams] = useSearchParams();
  const status = statuses.find(s => s === params.get('status')) ?? 'PROPOSED';
  const source = sourceFilters.find(s => s.value === params.get('source'))?.value ?? 'ALL';
  const setParam = (key: string, value: string) =>
    setParams(
      prev => {
        const next = new URLSearchParams(prev);
        next.set(key, value);
        return next;
      },
      {replace: true}
    );
  const [query, setQuery] = useState('');
  const list = useMarketMappings(status);
  const commodities = useMarketCommodities();
  const update = useUpdateMarketMapping();
  const {can} = usePermissions();
  const manage = can(PERMISSIONS.MARKET.DATA_MANAGE);
  const [drafts, setDrafts] = useState<Record<string, MappingDraft>>({});
  const [lastConfirmed, setLastConfirmed] = useState<MappingDraft | null>(null);
  const [focusId, setFocusId] = useState<string | null>(null);
  const [landedId, setLandedId] = useState<string | null>(null);

  // Ops clear hundreds of rows, so the whole status list is loaded, not a page at a time.
  const {hasNextPage, isFetchingNextPage, fetchNextPage} = list;
  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) void fetchNextPage();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);
  const {hasNextPage: moreCommodities, isFetchingNextPage: fetchingCommodities} = commodities;
  const fetchMoreCommodities = commodities.fetchNextPage;
  useEffect(() => {
    if (moreCommodities && !fetchingCommodities) void fetchMoreCommodities();
  }, [moreCommodities, fetchingCommodities, fetchMoreCommodities]);

  const options = useMemo(
    () =>
      (commodities.data?.pages.flatMap(page => page.data) ?? [])
        .filter(c => c.status === 'ACTIVE')
        .map(c => ({value: c.id, label: c.name + ' (' + c.code + ')', keywords: [c.code]}))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [commodities.data]
  );
  const loaded = list.data?.pages.flatMap(page => page.data) ?? [];
  const rows = loaded.filter(
    row => (source === 'ALL' || row.sourceCode === source) && matchesSearch(row, query)
  );
  const filtering = source !== 'ALL' || !!query.trim();

  useEffect(() => {
    if (!focusId) return;
    const row = document.querySelector(`[data-mapping-row="${CSS.escape(focusId)}"]`);
    row?.querySelector<HTMLElement>('[role="combobox"]')?.focus();
    setLandedId(focusId);
    setFocusId(null);
  }, [focusId, rows]);
  useEffect(() => {
    if (!landedId) return;
    const timer = setTimeout(() => setLandedId(null), 1200);
    return () => clearTimeout(timer);
  }, [landedId]);

  const draftOf = (id: string, fallback: MappingDraft) => drafts[id] ?? fallback;
  const setDraft = (id: string, draft: MappingDraft) => setDrafts(prev => ({...prev, [id]: draft}));

  return (
    <>
      <PageHeader
        title="Source mappings"
        description="A mapping decides which commodity a price belongs to. A wrong unit size makes every price for that name wrong by that factor."
      />
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <Segmented
          label="Mapping status"
          size="sm"
          value={status}
          options={statusOptions}
          onChange={value => setParam('status', value)}
        />
        <Segmented
          label="Source"
          size="sm"
          value={source}
          options={sourceOptions}
          onChange={value => setParam('source', value)}
        />
        <Input
          type="search"
          aria-label="Search external names"
          placeholder="Search external names"
          value={query}
          onChange={event => setQuery(event.target.value)}
          className="max-w-xs"
        />
      </div>
      {status === 'PROPOSED' && can(PERMISSIONS.MARKET.DATA_AUTOMAP) && (
        <AutoConfirmMappings key={source} source={source} />
      )}
      <p className="mb-3 text-body-sm text-ink-muted">
        The unit size is how many kg (or litres) one external unit is. 50 KG is 50. 3.3kg (1 Paint)
        is 3.3.
      </p>
      {list.isPending ? (
        <div role="status" aria-label="Loading mappings">
          <Skeleton className="h-32" />
        </div>
      ) : list.isError ? (
        <Alert>{errorMessage(list.error)}</Alert>
      ) : !rows.length ? (
        filtering && loaded.length ? (
          <EmptyState title="No mappings match these filters" />
        ) : status === 'PROPOSED' ? (
          <EmptyState
            title="No mappings waiting"
            description="New names from the next import appear here."
          />
        ) : (
          <EmptyState title={'No ' + status.toLowerCase() + ' mappings'} />
        )
      ) : (
        <ul
          className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface"
          aria-label={statusLabels[status] + ' mappings'}
        >
          {rows.map((row, index) => {
            const aboveRow = rows[index - 1];
            const above = aboveRow
              ? draftOf(aboveRow.id, draftFromMapping(aboveRow))
              : lastConfirmed;
            return (
              <MappingRow
                key={row.id}
                row={row}
                manage={manage}
                options={options}
                draft={draftOf(row.id, draftFromMapping(row))}
                onDraft={draft => setDraft(row.id, draft)}
                above={above?.commodityId ? above : null}
                busy={update.isPending}
                saving={update.isPending && update.variables?.id === row.id}
                landed={landedId === row.id}
                onConfirm={draft => {
                  const next = rows[index + 1] ?? aboveRow;
                  update.mutate(
                    {
                      id: row.id,
                      body: {
                        status: 'CONFIRMED',
                        commodityId: draft.commodityId ?? undefined,
                        kgPerUnit: draft.kgPerUnit,
                      },
                    },
                    {
                      onSuccess: () => {
                        setLastConfirmed(draft);
                        if (status === 'PROPOSED' && next) setFocusId(next.id);
                        toast.success('Confirmed. Applies the next time this source is imported.');
                      },
                    }
                  );
                }}
                onIgnore={() =>
                  update.mutate(
                    {id: row.id, body: {status: 'IGNORED'}},
                    {
                      onSuccess: () => toast.success('Ignored.'),
                    }
                  )
                }
              />
            );
          })}
        </ul>
      )}
    </>
  );
}
