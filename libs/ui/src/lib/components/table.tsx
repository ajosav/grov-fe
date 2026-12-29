import {
  type HTMLAttributes,
  type MouseEventHandler,
  type TdHTMLAttributes,
  type ThHTMLAttributes,
} from 'react';

import {ArrowDown, ArrowUp, ArrowUpDown} from 'lucide-react';

import {cn} from '../utils/cn';

/** Dense admin tables (the admin uses calm surfaces, no wash). */
export function Table({
  className,
  scrollLabel,
  ...props
}: HTMLAttributes<HTMLTableElement> & {scrollLabel?: string}) {
  return (
    <div
      className="w-full overflow-x-auto rounded-sm border border-line bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      role={scrollLabel ? 'region' : undefined}
      aria-label={scrollLabel}
      tabIndex={scrollLabel ? 0 : undefined}
    >
      <table className={cn('w-full caption-bottom text-body-sm', className)} {...props} />
    </div>
  );
}

export function TableHeader({className, ...props}: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('bg-surface-sunken', className)} {...props} />;
}

export function TableBody({className, ...props}: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />;
}

export function TableRow({className, ...props}: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        'border-b border-line hover:bg-surface-sunken/60 data-[state=selected]:bg-flame-tint',
        className
      )}
      {...props}
    />
  );
}

interface TableHeadProps extends ThHTMLAttributes<HTMLTableCellElement> {
  sorting?: {direction: 'asc' | 'desc' | false; onToggle?: MouseEventHandler<HTMLButtonElement>};
}

export function TableHead({className, sorting, children, ...props}: TableHeadProps) {
  const direction = sorting?.direction;
  const Icon = direction === 'asc' ? ArrowUp : direction === 'desc' ? ArrowDown : ArrowUpDown;
  return (
    <th
      className={cn(
        'h-11 px-4 text-left align-middle text-chip uppercase tracking-wide text-ink-muted',
        className
      )}
      aria-sort={
        sorting &&
        (direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none')
      }
      {...props}
    >
      {sorting ? (
        <button
          type="button"
          onClick={sorting.onToggle}
          className={cn(
            'inline-flex items-center gap-1 rounded-sm uppercase tracking-wide hover:text-ink',
            direction && 'text-ink'
          )}
        >
          {children}
          <Icon aria-hidden className={cn('size-3.5', !direction && 'opacity-50')} />
        </button>
      ) : (
        children
      )}
    </th>
  );
}

export function TableCell({className, ...props}: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-3 align-middle', className)} {...props} />;
}
