import {Link} from 'react-router';

import type {AssistantAdminInsights} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {Badge, Button} from '@pikazz/ui';

import {adminAssistantPath} from '../../../lib/assistant/screens';
import {BlockSurface} from './block-surface';

type Severity = AssistantAdminInsights['data']['findings'][number]['severity'];

const SEVERITY: Record<Severity, {label: string; tone: 'danger' | 'flame' | 'neutral'}> = {
  high: {label: 'Main cause', tone: 'danger'},
  medium: {label: 'Contributing', tone: 'flame'},
  low: {label: 'Worth knowing', tone: 'neutral'},
};

/**
 * An analysis answer. Every finding was checked on the server against the
 * evidence it cites; each evidence chip opens the screen the figure came from.
 */
export function InsightsBlock({block}: {block: AssistantAdminInsights}) {
  const {title, scope, asOf, summary, findings, actions, caveats} = block.data;
  const {access} = usePermissions();
  return (
    <BlockSurface title={title} scope={scope || 'Your stores'} at={asOf}>
      <div className="flex flex-col gap-4">
        <p className="font-semibold text-ink">{summary}</p>
        <ol className="flex flex-col gap-3" aria-label="Findings">
          {findings.map((finding, index) => {
            const severity = SEVERITY[finding.severity];
            return (
              <li key={`${index}:${finding.text}`} className="flex flex-col gap-1.5">
                <div className="flex items-start gap-2">
                  <Badge tone={severity.tone} className="shrink-0">
                    {severity.label}
                  </Badge>
                  <span className="text-ink">{finding.text}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 pl-1" aria-label="Evidence">
                  {finding.evidence.map(evidence => {
                    const to = evidence.screen
                      ? adminAssistantPath(evidence.screen, access)
                      : undefined;
                    return to ? (
                      <Link
                        key={evidence.id}
                        to={to}
                        title={evidence.label}
                        className="max-w-full truncate rounded-full bg-surface-sunken px-2.5 py-0.5 text-chip text-ink-muted underline-offset-2 hover:underline"
                      >
                        {evidence.label}
                      </Link>
                    ) : (
                      <span
                        key={evidence.id}
                        title={evidence.label}
                        className="max-w-full truncate rounded-full bg-surface-sunken px-2.5 py-0.5 text-chip text-ink-muted"
                      >
                        {evidence.label}
                      </span>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
        {actions.length ? (
          <div className="flex flex-col gap-2">
            <h4 className="text-label text-ink">What to do</h4>
            <ul className="flex flex-col gap-2">
              {actions.map((action, index) => {
                const to = action.screen ? adminAssistantPath(action.screen, access) : undefined;
                return (
                  <li
                    key={`${index}:${action.text}`}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="text-ink">{action.text}</span>
                    {to ? (
                      <Button asChild size="sm" variant="ghost" className="shrink-0">
                        <Link to={to}>Open</Link>
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        {caveats.length ? (
          <ul className="flex flex-col gap-1 text-chip text-ink-muted" aria-label="Limits">
            {caveats.map(caveat => (
              <li key={caveat}>{caveat}</li>
            ))}
          </ul>
        ) : null}
      </div>
    </BlockSurface>
  );
}
