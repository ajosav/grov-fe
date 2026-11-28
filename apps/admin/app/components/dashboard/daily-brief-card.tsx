import {Sparkles} from 'lucide-react';

import {ApiError} from '@grov/api';
import {useAdminBrief, useRefreshAdminBrief} from '@grov/hooks';
import {PERMISSIONS} from '@grov/models';
import {Can, errorMessage} from '@grov/shared';
import {Alert, Badge, Button, Panel, Skeleton} from '@grov/ui';

const REQUIREMENT = [PERMISSIONS.STOCK.READ, PERMISSIONS.PRODUCTS.READ, PERMISSIONS.ORDERS.READ];

function Brief() {
  const brief = useAdminBrief();
  const refresh = useRefreshAdminBrief();
  const forbidden = refresh.error ?? brief.error;
  if (forbidden instanceof ApiError && forbidden.status === 403) return null;
  if (brief.isPending) return <Skeleton aria-label="Loading daily brief" className="h-24" />;
  if (brief.isError)
    return (
      <Alert tone="info" title="Daily brief unavailable">
        {errorMessage(brief.error)}
      </Alert>
    );

  return (
    <Panel
      title={brief.data.headline}
      actions={
        <>
          {brief.data.status === 'completed' ? (
            <Badge tone="sky">
              <Sparkles aria-hidden className="size-3" /> AI brief
            </Badge>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            disabled={refresh.isPending}
            onClick={() => refresh.mutate()}
          >
            Refresh
          </Button>
        </>
      }
    >
      <ul className="list-disc space-y-1 pl-5 text-body-sm text-ink-muted">
        {brief.data.points.map((point, i) => (
          <li key={`${point}:${i}`}>{point}</li>
        ))}
      </ul>
      {refresh.isError ? (
        <p role="status" className="mt-2 text-body-sm text-ink-muted">
          {errorMessage(refresh.error)}
        </p>
      ) : null}
    </Panel>
  );
}

export function DailyBriefCard() {
  return (
    <Can anyOf={REQUIREMENT}>
      <Brief />
    </Can>
  );
}
