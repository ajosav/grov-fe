import {Link} from 'react-router';

import type {AssistantAdminDataTable} from '@pikazz/models';
import {usePermissions} from '@pikazz/shared';
import {Button, Table, TableBody, TableCell, TableHead, TableHeader, TableRow} from '@pikazz/ui';

import {adminAssistantPath} from '../../../lib/assistant/screens';
import {BlockSurface} from './block-surface';

export function AssistantDataTable({block}: {block: AssistantAdminDataTable}) {
  const {title, scope, asOf, columns, rows, total, hasMore, viewAll} = block.data;
  const {access} = usePermissions();
  const all = viewAll ? adminAssistantPath(viewAll, access) : undefined;
  return (
    <BlockSurface
      title={title}
      scope={scope}
      at={asOf}
      actions={
        all ? (
          <Button asChild size="sm" variant="ghost">
            <Link to={all}>View all</Link>
          </Button>
        ) : undefined
      }
    >
      <Table scrollLabel={title}>
        <TableHeader>
          <TableRow>
            {columns.map(column => (
              <TableHead
                key={column.key}
                className={column.align === 'end' ? 'text-right' : undefined}
              >
                {column.label}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, rowIndex) => {
            const to = row.screen ? adminAssistantPath(row.screen, access) : undefined;
            return (
              <TableRow key={row.ref ?? rowIndex}>
                {columns.map((column, index) => (
                  <TableCell
                    key={column.key}
                    className={column.align === 'end' ? 'text-right tabular' : undefined}
                  >
                    {index === 0 && to ? (
                      <Link to={to} className="font-semibold underline-offset-2 hover:underline">
                        {row.cells[column.key] ?? '—'}
                      </Link>
                    ) : (
                      (row.cells[column.key] ?? '—')
                    )}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
      {hasMore ? (
        <p className="mt-2 text-chip text-ink-muted">
          Showing {rows.length}
          {total > rows.length ? ` of at least ${total}` : ''}
        </p>
      ) : null}
    </BlockSurface>
  );
}
