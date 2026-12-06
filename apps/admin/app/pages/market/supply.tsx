import {useState} from 'react';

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
} from '@grov/ui';

import {SupplyClassChip} from '../../components/market/supply-class-chip';
import {supplyFactorDisplay} from '../../lib/market/supply';
import {paths} from '../../paths';

export const handle = {requires: {allOf: [PERMISSIONS.MARKET.DATA_VIEW]}};
export const meta = () => [{title: 'Supply and availability · ' + appConfig.brandName + ' admin'}];
function SupplyEvidence({row}: {row: SupplyAssessment}) {
  const {gate} = row;
  return (
    <div className="grid gap-4">
      <p>{row.reason}</p>
      <Panel title="Evidence">
        {row.factors.map((factor, index) => {
          const display = supplyFactorDisplay(factor.name, factor.value, factor.unit);
          return (
            <p key={factor.name + index}>
              <strong>{display.label}</strong> · {display.text} ·{' '}
              {factor.role === 'used' ? 'Used' : 'Context only. Did not affect the class.'}
            </p>
          );
        })}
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
        <p>Price series · {row.priceBasis ?? 'Unavailable'}</p>
        <p>States · {row.states.join(', ') || 'Unavailable'}</p>
        <p>Calendar confidence · {row.calendarConfidence.join(', ') || 'Unavailable'}</p>
        {row.calendarConfidence.includes('LOW') && (
          <p>Based on a starter calendar not yet reviewed in the field.</p>
        )}
        <p>Model · {row.modelVersion}</p>
      </Panel>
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
        description="Higher scarcity risk means more pressure on harvest prices. Lower risk means less pressure."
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
        <div className="grid gap-3">
          {query.data.map(row => (
            <Panel
              key={row.commodityCode}
              title={row.commodityName}
              actions={<SupplyClassChip supplyClass={row.supplyClass} live={row.gate?.live} />}
            >
              <p>{row.reason}</p>
              <p>
                Crop year · {row.cropYear ?? 'Unavailable'} · As of {row.asOfMonth.slice(0, 7)}
              </p>
              <Button variant="outline" onClick={() => setDetail(row)}>
                View evidence
              </Button>
            </Panel>
          ))}
        </div>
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
