import {type ReactNode, useState} from 'react';

import {BarChart3} from 'lucide-react';
import {useSearchParams} from 'react-router';

import {useAdminAiUsage, useAdminAiUsageFor} from '@pikazz/hooks';
import {appConfig, PERMISSIONS} from '@pikazz/models';
import {errorMessage, PageHeader} from '@pikazz/shared';
import {
  Alert,
  Button,
  ColumnChart,
  type ColumnDef,
  DataTable,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Panel,
  periodParams,
  PeriodPicker,
  readPeriod,
  Skeleton,
  StatStrip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  writePeriod,
} from '@pikazz/ui';

import type {AdminRouteHandle} from '../../lib/access/route-access';
import {formatUsd} from '../../lib/assistant/format-usd';
import type {Route} from './+types/ai-usage';

export const handle = {
  requires: {allOf: [PERMISSIONS.ASSISTANT.USAGE_READ]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `AI usage · ${appConfig.brandName} admin`}];

const date = new Intl.DateTimeFormat('en-NG', {timeZone: 'Africa/Lagos', dateStyle: 'medium'});
const count = new Intl.NumberFormat('en-NG');

/** Numbers line up on the right, headers too. */
const end = (content: ReactNode) => <span className="block text-right tabular">{content}</span>;

type UsageRow = NonNullable<ReturnType<typeof useAdminAiUsage>['data']>['items'][number];

const COLUMNS: ColumnDef<UsageRow, unknown>[] = [
  {
    id: 'name',
    header: 'Name',
    cell: ({row}) => (
      <>
        <span className="font-semibold">
          {row.original.name ?? row.original.email ?? 'Unknown account'}
        </span>
        {row.original.title ? (
          <p className="text-chip text-ink-muted">{row.original.title}</p>
        ) : null}
      </>
    ),
  },
  {id: 'turns', header: () => end('Turns'), cell: ({row}) => end(count.format(row.original.turns))},
  {id: 'tasks', header: () => end('Tasks'), cell: ({row}) => end(count.format(row.original.tasks))},
  {
    id: 'tokens',
    header: () => end('Tokens'),
    cell: ({row}) => end(count.format(row.original.inputTokens + row.original.outputTokens)),
  },
  {
    id: 'cost',
    header: () => end('Cost'),
    cell: ({row}) => end(formatUsd(row.original.costMicroUsd)),
  },
  {
    id: 'lastUsed',
    header: () => end('Last used'),
    cell: ({row}) => end(date.format(new Date(row.original.lastUsedAt))),
  },
];

export default function AiUsage() {
  const [params, setParams] = useSearchParams();
  const [actorId, setActorId] = useState<string>();
  // The same period picker and URL keys as the analytics pages.
  const period = readPeriod(params);
  const page = Math.min(1_000_000, Math.max(1, Math.floor(Number(params.get('page')) || 1)));
  const query = periodParams(period);
  const usage = useAdminAiUsage({...query, page});
  const details = useAdminAiUsageFor(actorId, query);
  const totals = usage.data?.totals;
  const update = (patch: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(params);
    patch(next);
    setParams(next, {replace: true, preventScrollReset: true});
  };
  return (
    <div className="grid gap-5">
      <PageHeader
        title="AI usage"
        description="See activity and model costs for each administrator."
      />
      <div className="flex flex-wrap items-center gap-2">
        <PeriodPicker
          value={period}
          onChange={value =>
            update(next => {
              writePeriod(next, value);
              next.delete('page');
            })
          }
        />
      </div>
      <StatStrip
        loading={usage.isPending}
        stats={[
          {key: 'turns', label: 'Turns', value: count.format(totals?.turns ?? 0)},
          {key: 'tasks', label: 'Tasks', value: count.format(totals?.tasks ?? 0)},
          {
            key: 'tokens',
            label: 'Tokens',
            value: count.format((totals?.inputTokens ?? 0) + (totals?.outputTokens ?? 0)),
          },
          {
            key: 'cost',
            label: 'Cost',
            value: totals?.costComplete ? formatUsd(totals.costMicroUsd) : 'Cost not set',
          },
        ]}
      />
      {usage.isError ? (
        <Alert tone="danger" title="Couldn’t load AI usage">
          {errorMessage(usage.error)}
        </Alert>
      ) : usage.isPending ? (
        <Skeleton className="h-60" />
      ) : usage.data.items.length === 0 ? (
        <EmptyState icon={<BarChart3 />} title="No AI usage in this period" />
      ) : (
        <Panel title="Usage by administrator" flush>
          <DataTable
            columns={COLUMNS}
            data={usage.data.items}
            getRowId={row => row.actorId}
            onRowClick={row => setActorId(row.actorId)}
            caption="AI usage by administrator"
            footer={
              <div className="flex justify-end gap-2 border-t border-line p-3">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={page === 1}
                  onClick={() => update(next => next.set('page', String(page - 1)))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={page * usage.data.pageSize >= usage.data.actorCount}
                  onClick={() => update(next => next.set('page', String(page + 1)))}
                >
                  Next
                </Button>
              </div>
            }
          />
        </Panel>
      )}
      <Dialog open={Boolean(actorId)} onOpenChange={open => !open && setActorId(undefined)}>
        <DialogContent layout="side" className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{details.data?.actor.name ?? 'AI usage details'}</DialogTitle>
            <DialogDescription>
              {details.data?.actor.title ?? 'Activity in the selected period'}
            </DialogDescription>
          </DialogHeader>
          {details.isError ? (
            <Alert tone="danger" title="Couldn’t load details">
              {errorMessage(details.error)}
            </Alert>
          ) : details.isPending ? (
            <Skeleton className="h-48" />
          ) : (
            <div className="grid gap-4">
              <Panel title="Daily tokens">
                <ColumnChart
                  points={details.data.daily.map(item => ({x: item.day, value: item.tokens}))}
                  label="Tokens"
                  formatX={day => date.format(new Date(day))}
                />
              </Panel>
              <Panel title="Usage by agent or task" flush>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Agent or task</TableHead>
                      <TableHead className="text-right">Calls</TableHead>
                      <TableHead className="text-right">Tokens</TableHead>
                      <TableHead className="text-right">Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {details.data.byAgent.map(item => (
                      <TableRow key={`${item.agent}:${item.kind}`}>
                        <TableCell>
                          {item.agent}
                          <p className="text-chip text-ink-muted">{item.kind}</p>
                        </TableCell>
                        <TableCell className="text-right tabular">
                          {count.format(item.calls)}
                        </TableCell>
                        <TableCell className="text-right tabular">
                          {count.format(item.tokens)}
                        </TableCell>
                        <TableCell className="text-right tabular">
                          {formatUsd(item.costMicroUsd)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Panel>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
