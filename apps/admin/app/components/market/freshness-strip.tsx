import {Link} from 'react-router';

import type {MarketFreshness} from '@grov/models';
import {
  Alert,
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@grov/ui';

import {formatDay, formatMonth} from '../../lib/market/prices';
import {paths} from '../../paths';

type Source = MarketFreshness['sources'][number];

const runTone = {
  SUCCEEDED: 'leaf',
  FAILED: 'danger',
  PARTIAL: 'palm',
  RUNNING: 'sky',
  SKIPPED: 'neutral',
} as const;

function runLabel(status: Source['lastRunStatus']) {
  return status ? status.charAt(0) + status.slice(1).toLowerCase() : 'Never run';
}

function SourceRow({source}: {source: Source}) {
  const unmapped = source.rowsUnmapped ?? 0;
  return (
    <TableRow>
      <TableCell className="align-top font-semibold">
        {source.sourceName}
        {source.lastRunStatus === 'FAILED' && source.lastError && (
          <details className="mt-1 font-normal">
            <summary className="cursor-pointer text-body-sm underline underline-offset-4">
              Show error
            </summary>
            <Alert tone="danger" className="mt-2 break-words">
              {source.lastError}
            </Alert>
          </details>
        )}
      </TableCell>
      <TableCell className="align-top">
        <Badge tone={source.lastRunStatus ? runTone[source.lastRunStatus] : 'neutral'}>
          {runLabel(source.lastRunStatus)}
        </Badge>
      </TableCell>
      <TableCell className="align-top tabular">{formatDay(source.lastLoadedAt)}</TableCell>
      <TableCell className="align-top tabular">{formatMonth(source.newestPriceMonth)}</TableCell>
      <TableCell className="align-top">
        {unmapped > 0 ? (
          <Link
            to={paths.marketMappings}
            className="font-semibold text-flame-strong underline underline-offset-4"
          >
            {unmapped} rows waiting on mappings
          </Link>
        ) : (
          <span className="text-ink-muted">None</span>
        )}
      </TableCell>
    </TableRow>
  );
}

/** One table, one surface: every source on the same columns so a stale one stands out. */
export function FreshnessStrip({data}: {data: MarketFreshness}) {
  const forecastTone =
    data.lastForecastRunStatus === 'FAILED'
      ? 'danger'
      : data.lastForecastRunStatus === 'SUCCEEDED'
        ? 'leaf'
        : 'neutral';
  return (
    <section aria-label="Data freshness" className="mb-8">
      <Table scrollLabel="Data freshness by source">
        <TableHeader>
          <TableRow>
            <TableHead>Source</TableHead>
            <TableHead>Last run</TableHead>
            <TableHead>Last loaded</TableHead>
            <TableHead>Newest price</TableHead>
            <TableHead>Mappings</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.sources.map(source => (
            <SourceRow key={source.sourceCode} source={source} />
          ))}
          <TableRow>
            <TableCell className="font-semibold">Forecast run</TableCell>
            <TableCell>
              <Badge tone={forecastTone}>{runLabel(data.lastForecastRunStatus)}</Badge>
            </TableCell>
            <TableCell className="tabular" colSpan={3}>
              Last success {formatDay(data.lastForecastSuccessAt)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </section>
  );
}
