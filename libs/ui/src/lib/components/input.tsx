import {forwardRef, type InputHTMLAttributes} from 'react';

import {cn} from '../utils/cn';

export const inputClasses = cn(
  'flex h-(--field-h) w-full min-w-0 rounded-md border-2 border-transparent bg-surface-sunken px-4 text-body font-medium text-ink shadow-input',
  'placeholder:text-ink-muted transition-[border-color,background-color] outline-none',
  'focus-visible:border-ink focus-visible:bg-surface',
  'aria-invalid:border-danger-base aria-invalid:bg-surface',
  'disabled:cursor-not-allowed disabled:text-ink-muted disabled:opacity-60',
  'file:border-0 file:bg-transparent file:text-body-sm file:font-semibold'
);

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {className, type = 'text', ...props},
  ref
) {
  return <input ref={ref} type={type} className={cn(inputClasses, className)} {...props} />;
});
