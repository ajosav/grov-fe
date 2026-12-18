import {useState} from 'react';

import {useAutoConfirmMarketMappings} from '@grov/hooks';
import {errorMessage} from '@grov/shared';
import {
  Alert,
  Badge,
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@grov/ui';

import {reasonLabel, sourceLabel} from '../../lib/market/mappings';

type AutoConfirmResult = NonNullable<ReturnType<typeof useAutoConfirmMarketMappings>['data']>;

export function AutoConfirmMappings({source}: {source: string}) {
  const run = useAutoConfirmMarketMappings();
  const [open, setOpen] = useState(false);
  const result = run.data;
  const scope = source === 'ALL' ? 'all sources' : sourceLabel(source);
  const submit = (dryRun: boolean) =>
    run.mutate(source === 'ALL' ? {dryRun} : {dryRun, sourceCode: source}, {
      onSuccess: () => setOpen(true),
    });
  const confirming = run.isPending && !run.variables.dryRun;
  const canConfirm = (!!result?.dryRun && result.confirmed > 0) || confirming;

  return (
    <section
      aria-label="Auto-confirm mappings"
      className="mb-4 grid gap-2 rounded-md border border-line bg-surface p-4"
    >
      <p className="text-body-sm">
        Check all proposed mappings for {scope}, including those outside your search.
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          loading={run.isPending && run.variables.dryRun}
          disabled={run.isPending}
          onClick={() => submit(true)}
        >
          Preview auto-confirmation
        </Button>
        {result && !run.isPending && (
          <Button variant="outline" onClick={() => setOpen(true)}>
            View details
          </Button>
        )}
      </div>
      <p role="status" className="empty:hidden text-body-sm text-ink-muted">
        {run.isPending
          ? run.variables.dryRun
            ? 'Checking proposed mappings…'
            : 'Confirming eligible mappings…'
          : result &&
            `${result.evaluated} evaluated · ${result.confirmed} ${result.dryRun ? 'eligible' : 'confirmed'} · ${result.queued} queued for review`}
      </p>
      {run.isError && !open && <Alert>{errorMessage(run.error)}</Alert>}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {result && !result.dryRun ? 'Auto-confirmation result' : 'Auto-confirmation preview'}
            </DialogTitle>
            <DialogDescription>
              {result && !result.dryRun
                ? 'These mappings were confirmed by the rule.'
                : 'Nothing has changed yet. Confirm to apply the eligible mappings.'}
            </DialogDescription>
          </DialogHeader>
          {run.isPending ? (
            <p className="text-body-sm text-ink-muted">Working…</p>
          ) : (
            result && <AutoConfirmDetails result={result} />
          )}
          {run.isError && <Alert>{errorMessage(run.error)}</Alert>}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Close
            </Button>
            {canConfirm && (
              <Button variant="night" loading={confirming} onClick={() => submit(false)}>
                Confirm eligible mappings
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}

function AutoConfirmDetails({result}: {result: AutoConfirmResult}) {
  if (result.evaluated === 0) {
    return (
      <p className="text-body-sm text-ink-muted">
        Nothing to check. There are no proposed mappings here yet. New names appear after an import.
      </p>
    );
  }
  const items = result.items ?? [];
  const reasons = Object.entries(result.reasonCounts ?? {}).sort((a, b) => b[1] - a[1]);
  return (
    <div className="grid gap-2">
      {!result.dryRun && result.confirmed > 0 && (
        <p className="text-body-sm text-ink-muted">
          Confirmed mappings moved to the Confirmed tab. Their prices load the next time each source
          is imported.
        </p>
      )}
      {reasons.length > 0 && (
        <ul aria-label="Why mappings were queued" className="flex flex-wrap gap-1.5">
          {reasons.map(([code, count]) => (
            <li key={code}>
              <Badge>
                {reasonLabel(code)} · {count}
              </Badge>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <details open className="rounded-md border border-line">
          <summary className="cursor-pointer px-3 py-2 text-body-sm font-medium">
            {items.length} {items.length === 1 ? 'mapping' : 'mappings'}
            {items.length < result.evaluated ? ' of ' + result.evaluated : ''}, confirmations first
          </summary>
          <div className="max-h-[50dvh] overflow-auto">
            <table className="w-full text-left text-body-sm">
              <thead className="sticky top-0 bg-surface-sunken text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-medium">Result</th>
                  <th className="px-3 py-2 font-medium">Source</th>
                  <th className="px-3 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium">Unit</th>
                  <th className="px-3 py-2 font-medium">Commodity</th>
                  <th className="px-3 py-2 font-medium">Why</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map(item => (
                  <tr key={item.id}>
                    <td className="px-3 py-2">
                      <Badge tone={item.decision === 'CONFIRM' ? 'leaf' : 'neutral'}>
                        {item.decision === 'CONFIRM'
                          ? result.dryRun
                            ? 'Eligible'
                            : 'Confirmed'
                          : 'Review'}
                      </Badge>
                    </td>
                    <td className="px-3 py-2">{sourceLabel(item.sourceCode)}</td>
                    <td className="px-3 py-2">{item.externalCommodity}</td>
                    <td className="px-3 py-2">{item.externalUnit}</td>
                    <td className="px-3 py-2">{item.commodityCode ?? '—'}</td>
                    <td className="px-3 py-2 text-ink-muted">
                      {item.reasons.length ? item.reasons.map(reasonLabel).join(', ') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}
    </div>
  );
}
