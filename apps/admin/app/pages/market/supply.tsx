import {type ReactNode, useState} from 'react';

import {Link} from 'react-router';

import {useMarketSupply} from '@grov/hooks';
import {appConfig, PERMISSIONS, type SupplyAssessment} from '@grov/models';
import {errorMessage, PageHeader} from '@grov/shared';
import {
  Alert,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  EmptyState,
  Panel,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@grov/ui';

import {SeasonWatchChip, SupplyClassChip} from '../../components/market/supply-class-chip';
import {formatMonth} from '../../lib/market/prices';
import {seasonWatch, supplyFactorDisplay} from '../../lib/market/supply';
import {paths} from '../../paths';

export const handle = {requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}};
export const meta = () => [{title: 'Supply and availability · ' + appConfig.brandName + ' admin'}];
function Fact({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="grid gap-0.5 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-body-sm text-ink-muted">{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

function SupplyEvidence({row}: {row: SupplyAssessment}) {
  const {gate} = row;
  return (
    <div className="grid gap-4">
      <p>{row.reason}</p>
      <Panel title="Evidence">
        <dl className="grid gap-3">
          {row.factors.map((factor, index) => {
            const display = supplyFactorDisplay(
              factor.name,
              factor.value,
              factor.unit,
              factor.note
            );
            return (
              <Fact key={factor.name + index} label={display.label}>
                {display.text} ·{' '}
                <span className="text-ink-muted">
                  {factor.role === 'used'
                    ? 'Used'
                    : factor.role === 'watch'
                      ? 'Rule-based. Not back-tested. Did not affect the class.'
                      : 'Context only. Did not affect the class.'}
                </span>
              </Fact>
            );
          })}
        </dl>
      </Panel>
      {gate && (
        <Panel title="Rainfall back-test">
          <p>
            Rainfall won in {gate.wins} of {gate.nTest} scored crop years.
          </p>
          <p>
            Baseline error {gate.maeBaseline ?? 'unavailable'} · Rainfall error{' '}
            {gate.maeRainfall ?? 'unavailable'}
          </p>
          {gate.slope !== null && (
            <p>
              {gate.slope < 0
                ? 'Less rain, higher harvest prices'
                : gate.slope > 0
                  ? 'More rain, higher harvest prices'
                  : 'No fitted change in harvest prices'}
            </p>
          )}
          <p>{gate.reason}</p>
        </Panel>
      )}
      <Panel title="Data basis">
        <dl className="grid gap-3">
          <Fact label="Price series">{row.priceBasis ?? 'Unavailable'}</Fact>
          <Fact label="States">{row.states.join(', ') || 'Unavailable'}</Fact>
          <Fact label="Calendar confidence">
            {row.calendarConfidence.join(', ') || 'Unavailable'}
          </Fact>
          <Fact label="Model">{row.modelVersion}</Fact>
        </dl>
        {row.calendarConfidence.includes('LOW') && (
          <p className="mt-3 text-body-sm text-ink-muted">
            Based on a starter calendar not yet reviewed in the field.
          </p>
        )}
      </Panel>
    </div>
  );
}
function SeasonWatchCell({row}: {row: SupplyAssessment}) {
  const watch = seasonWatch(row.factors);
  if (!watch) return <span className="text-ink-muted">Unavailable</span>;
  return (
    <div className="grid gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <SeasonWatchChip watching={watch.watching} />
        {watch.watching && watch.states.length > 0 && (
          <span className="text-body-sm text-ink-muted">{watch.states.join(', ')}</span>
        )}
      </div>
      {watch.phase && <p className="text-body-sm text-ink-muted">{watch.phase}</p>}
    </div>
  );
}

export default function Supply() {
  const query = useMarketSupply();
  const [detail, setDetail] = useState<SupplyAssessment | null>(null);
  return (
    <>
      <PageHeader
        title="Supply and availability"
        description="Higher scarcity risk means more pressure on harvest prices. The class needs years of price history to be earned. The season watch needs none: it reads the crop calendar, recent rain and recent prices with plain rules, and is not back-tested."
      />
      {query.isPending ? (
        <div role="status" aria-label="Loading supply assessments">
          <Skeleton className="h-24" />
        </div>
      ) : query.isError ? (
        <Alert>{errorMessage(query.error)}</Alert>
      ) : query.data.length === 0 ? (
        <EmptyState
          title="No supply assessments yet"
          description="The model needs approved crop calendars and stored rainfall before it can assess supply."
          action={<Link to={paths.cropCalendar}>Open crop calendar</Link>}
        />
      ) : (
        <Table scrollLabel="Supply assessments">
          <TableHeader>
            <TableRow>
              <TableHead>Commodity</TableHead>
              <TableHead>Season watch</TableHead>
              <TableHead>Scarcity risk</TableHead>
              <TableHead>Why</TableHead>
              <TableHead>Basis</TableHead>
              <TableHead>
                <span className="sr-only">Evidence</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {query.data.map(row => (
              <TableRow key={row.commodityCode} className="admin-row-in">
                <TableCell className="align-top font-semibold">{row.commodityName}</TableCell>
                <TableCell className="max-w-xs align-top">
                  <SeasonWatchCell row={row} />
                </TableCell>
                <TableCell className="align-top">
                  <SupplyClassChip supplyClass={row.supplyClass} live={row.gate?.live} />
                </TableCell>
                <TableCell className="max-w-md align-top">{row.reason}</TableCell>
                <TableCell className="align-top text-ink-muted">
                  Crop year {row.cropYear ?? 'unavailable'} · as of {formatMonth(row.asOfMonth)}
                </TableCell>
                <TableCell className="text-right align-top">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`View evidence for ${row.commodityName}`}
                    onClick={() => setDetail(row)}
                  >
                    View evidence
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      <Dialog
        open={!!detail}
        onOpenChange={open => {
          if (!open) setDetail(null);
        }}
      >
        {detail && (
          <DialogContent layout="side">
            <DialogTitle>{detail.commodityName} supply evidence</DialogTitle>
            <SupplyEvidence row={detail} />
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
