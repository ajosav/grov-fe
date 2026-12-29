import {Toaster as Sonner, type ToasterProps} from 'sonner';

import {useTheme} from '../theme/theme-provider';

export {toast} from 'sonner';

/** Toasts follow the app theme and Pikazz tokens. Mount once, inside ThemeProvider. */
export function Toaster(props: ToasterProps) {
  const {resolved} = useTheme();
  return (
    <Sonner
      theme={resolved}
      position="top-center"
      toastOptions={{
        classNames: {
          toast:
            'group rounded-xl! border-0! bg-night! text-on-night! shadow-float! font-sans text-body',
          description: 'text-on-night-muted!',
          actionButton: 'bg-on-night! text-on-bright!',
          cancelButton: 'bg-night-hi! text-on-night!',
        },
      }}
      {...props}
    />
  );
}
