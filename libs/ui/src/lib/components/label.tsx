import {type ComponentProps} from 'react';

import {Label as LabelPrimitive} from 'radix-ui';

import {cn} from '../utils/cn';

export function Label({className, ...props}: ComponentProps<typeof LabelPrimitive.Root>) {
  return (
    <LabelPrimitive.Root
      className={cn(
        'text-body-sm font-medium text-ink-muted peer-disabled:cursor-not-allowed peer-disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
}
