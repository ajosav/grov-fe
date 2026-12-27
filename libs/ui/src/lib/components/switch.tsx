import {type ComponentProps} from 'react';

import {Switch as SwitchPrimitive} from 'radix-ui';

import {cn} from '../utils/cn';

export function Switch({className, ...props}: ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      className={cn(
        'peer inline-flex h-6.5 w-11 shrink-0 items-center rounded-pill transition-colors outline-none',
        'focus-visible:ring-4 focus-visible:ring-flame/16 disabled:cursor-not-allowed disabled:opacity-60',
        'data-[state=checked]:bg-flame data-[state=unchecked]:bg-line',
        className
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb className="pointer-events-none block size-5 rounded-pill bg-surface shadow-badge transition-transform data-[state=checked]:translate-x-[21px] data-[state=unchecked]:translate-x-[3px]" />
    </SwitchPrimitive.Root>
  );
}
