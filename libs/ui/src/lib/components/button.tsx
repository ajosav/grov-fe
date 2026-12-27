import {type ButtonHTMLAttributes, forwardRef} from 'react';

import {cva, type VariantProps} from 'class-variance-authority';
import {Slot} from 'radix-ui';

import {cn} from '../utils/cn';
import {Spinner} from './spinner';

export const buttonVariants = cva(
  [
    'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-pill font-sans text-label',
    'transition-[background-color,color,box-shadow,opacity] duration-150 ease-out active:opacity-75',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
    'disabled:pointer-events-none disabled:bg-action-disabled disabled:text-on-action-disabled disabled:shadow-none',
    '[&_svg]:size-5 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        /** The main action on a screen: ink pill (white in dark). */
        primary: 'bg-primary text-primary-foreground shadow-flame hover:bg-primary-hover',
        /** Flame pill, ink label. At most one per screen, for the "do it" moment (top up, pay). */
        accent: 'bg-flame text-on-bright shadow-flame hover:opacity-90',
        /** Dark in both themes, for panels that never flip. */
        night: 'bg-night text-on-night shadow-flame hover:bg-night-hi',
        secondary: 'bg-surface-sunken text-ink shadow-input hover:bg-line',
        /** White pill: secondary on the grey canvas, and round icon buttons. */
        outline: 'bg-surface text-ink shadow-input hover:bg-surface-sunken',
        ghost: 'bg-transparent text-ink hover:bg-line',
        /** Quiet accent action: flame label, tint on hover. For contextual quick actions (e.g. on a selection). */
        quiet: 'bg-transparent text-flame-strong hover:bg-flame-tint',
        danger: 'bg-danger-base text-destructive-foreground shadow-flame hover:opacity-90',
        link: 'h-auto rounded-sm px-0 text-ink underline underline-offset-4 hover:text-flame-strong',
      },
      size: {
        /** 32px tall; the pseudo-element keeps a 44px touch target. */
        sm: 'relative h-8 px-3 text-body-sm font-medium after:absolute after:inset-x-0 after:-inset-y-1.5 [&_svg]:size-4',
        md: 'h-11 px-5',
        lg: 'h-14 px-6',
        icon: 'size-12 [&_svg]:size-6',
        'icon-sm': 'size-10',
      },
      block: {true: 'w-full'},
    },
    defaultVariants: {variant: 'primary', size: 'md'},
  }
);

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  /** Render the child element (e.g. a router `<Link>`) with button styles. */
  asChild?: boolean;
  /** Shows a spinner, sets `aria-busy` and blocks clicks. */
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {className, variant, size, block, asChild = false, loading = false, disabled, children, ...props},
  ref
) {
  const classes = cn(buttonVariants({variant, size, block}), className);
  if (asChild) {
    return (
      <Slot.Root ref={ref} className={classes} {...props}>
        {children}
      </Slot.Root>
    );
  }
  return (
    <button
      ref={ref}
      type={props.type ?? 'button'}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Spinner label="" /> : null}
      {children}
    </button>
  );
});
