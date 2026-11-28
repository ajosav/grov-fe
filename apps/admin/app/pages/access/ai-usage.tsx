import {useState} from 'react';

import {BarChart3} from 'lucide-react';
import {useSearchParams} from 'react-router';

import {useAdminAiUsage, useAdminAiUsageFor} from '@grov/hooks';
import {appConfig, type AssistantUsageDetailsQuery, PERMISSIONS} from '@grov/models';
import {errorMessage, PageHeader} from '@grov/shared';
import {
  Alert,
  Button,
  ColumnChart,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  EmptyState,
  Input,
  Panel,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  StatStrip,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@grov/ui';

import type {AdminRouteHandle} from '../../lib/access/route-access';
import {formatUsd} from '../../lib/assistant/format-usd';
import type {Route} from './+types/ai-usage';

export const handle = {
  requires: {allOf: [PERMISSIONS.ASSISTANT.USAGE_READ]},
} satisfies AdminRouteHandle;

export const meta: Route.MetaFunction = () => [{title: `AI usage · ${appConfig.brandName} admin`}];

const date = new Intl.DateTimeFormat('en-NG', {timeZone: 'Africa/Lagos', dateStyle: 'medium'});
const dayInLagos = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Lagos',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});
const count = new Intl.NumberFormat('en-NG');
const day = (value: Date) => value.toISOString().slice(0, 10);

function bounds(period: string, params: URLSearchParams): AssistantUsageDetailsQuery {
  if (period === 'custom')
    return {from: params.get('from') || undefined, to: params.get('to') || undefined};
  const now = dayInLagos.format(new Date());
  const today = new Date(now + 'T00:00:00Z');
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  if (period === 'this_month') return {from: day(new Date(Date.UTC(year, month, 1))), to: now};
  if (period === 'last_month')
    return {
      from: day(new Date(Date.UTC(year, month - 1, 1))),
      to: day(new Date(Date.UTC(year, month, 0))),
    };
  const start = new Date(today);
  start.setUTCDate(start.getUTCDate() - (period === '7' ? 6 : 29));
  return {from: day(start), to: now};
}

export default function AiUsage() {
  const [params, setParams] = useSearchParams();
  const [actorId, setActorId] = useState<string>();
  const period = params.get('period') ?? '30';
  const page = Math.min(1_000_000, Math.max(1, Math.floor(Number(params.get('page')) || 1)));
  const query = bounds(period, params);
  const usage = useAdminAiUsage({...query, page});
  const details = useAdminAiUsageFor(actorId, query);
  const totals = usage.data?.totals;
  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };
  return (
    <div className="grid gap-5">
      <PageHeader
        title="AI usage"
        description="See activity and model costs for each administrator."
      />
      <div className="flex flex-wrap items-end gap-3">
        <div className="grid gap-1 text-body-sm">
          <span id="ai-usage-period">Period</span>
          <Select value={period} onValueChange={value => update('period', value)}>
            <SelectTrigger aria-labelledby="ai-usage-period">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="this_month">This month</SelectItem>
              <SelectItem value="last_month">Last month</SelectItem>
              <SelectItem value="custom">Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {period === 'custom' ? (
          <>
            <label htmlFor="ai-usage-from" className="grid gap-1 text-body-sm">
              From{' '}
              <Input
                id="ai-usage-from"
                type="date"
                value={params.get('from') ?? ''}
                onChange={e => update('from', e.target.value)}
              />
            </label>
            <label htmlFor="ai-usage-to" className="grid gap-1 text-body-sm">
              To{' '}
              <Input
                id="ai-usage-to"
                type="date"
                value={params.get('to') ?? ''}
                onChange={e => update('to', e.target.value)}
              />
            </label>
          </>
        ) : null}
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
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Turns</TableHead>
                <TableHead>Tasks</TableHead>
                <TableHead>Tokens</TableHead>
                <TableHead>Cost</TableHead>
                <TableHead>Last used</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {usage.data.items.map(row => (
                <TableRow
                  key={row.actorId}
                  onClick={() => setActorId(row.actorId)}
                  className="cursor-pointer"
                >
                  <TableCell>
                    <button
                      type="button"
                      className="text-left font-semibold hover:underline"
                      onClick={event => {
                        event.stopPropagation();
                        setActorId(row.actorId);
                      }}
                    >
                      {row.name ?? row.email ?? 'Unknown account'}
                    </button>
                    {row.title ? <p className="text-chip text-ink-muted">{row.title}</p> : null}
                  </TableCell>
                  <TableCell>{count.format(row.turns)}</TableCell>
                  <TableCell>{count.format(row.tasks)}</TableCell>
                  <TableCell>{count.format(row.inputTokens + row.outputTokens)}</TableCell>
                  <TableCell>{formatUsd(row.costMicroUsd)}</TableCell>
                  <TableCell>{date.format(new Date(row.lastUsedAt))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex justify-end gap-2 border-t border-line p-3">
            <Button
              size="sm"
              variant="ghost"
              disabled={page === 1}
              onClick={() => update('page', String(page - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={page * usage.data.pageSize >= usage.data.actorCount}
              onClick={() => update('page', String(page + 1))}
            >
              Next
            </Button>
          </div>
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
                      <TableHead>Calls</TableHead>
                      <TableHead>Tokens</TableHead>
                      <TableHead>Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {details.data.byAgent.map(item => (
                      <TableRow key={`${item.agent}:${item.kind}`}>
                        <TableCell>
                          {item.agent}
                          <p className="text-chip text-ink-muted">{item.kind}</p>
                        </TableCell>
                        <TableCell>{count.format(item.calls)}</TableCell>
                        <TableCell>{count.format(item.tokens)}</TableCell>
                        <TableCell>{formatUsd(item.costMicroUsd)}</TableCell>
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
