import type {ReactNode} from 'react';

import {Panel} from '@pikazz/ui';

const asOf = new Intl.DateTimeFormat('en-NG', {
  timeZone: 'Africa/Lagos',
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function BlockSurface({
  title,
  scope,
  at,
  actions,
  children,
}: {
  title: string;
  scope: string;
  at: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Panel
      title={title}
      description={`${scope} · As of ${asOf.format(new Date(at))} WAT`}
      actions={actions}
      className="w-full"
    >
      {children}
    </Panel>
  );
}
