import {type HTMLAttributes} from 'react';

import {cn} from '../utils/cn';

export function Skeleton({className, ...props}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden
      className={cn('animate-pulse rounded-md bg-line motion-reduce:animate-none', className)}
      {...props}
    />
  );
}
