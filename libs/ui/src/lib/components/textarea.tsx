import {forwardRef, type TextareaHTMLAttributes} from 'react';

import {cn} from '../utils/cn';

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({className, ...props}, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'flex min-h-28 w-full resize-y rounded-md border-2 border-transparent bg-surface-sunken px-4 py-3 text-body font-medium text-ink shadow-input',
        'placeholder:text-ink-muted outline-none transition-[border-color,background-color]',
        'focus-visible:border-ink focus-visible:bg-surface',
        'aria-invalid:border-danger-base aria-invalid:bg-surface disabled:cursor-not-allowed disabled:text-ink-muted disabled:opacity-60',
        className
      )}
      {...props}
    />
  );
});
