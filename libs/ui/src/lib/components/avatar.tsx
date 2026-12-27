import {cn} from '../utils/cn';

export interface AvatarProps {
  name: string;
  className?: string;
}

const COLOURS = [
  'bg-avatar-rose text-avatar-rose-on',
  'bg-avatar-coral text-avatar-coral-on',
  'bg-avatar-orange text-avatar-orange-on',
  'bg-avatar-yellow text-avatar-yellow-on',
  'bg-avatar-lime text-avatar-lime-on',
  'bg-avatar-green text-avatar-green-on',
  'bg-avatar-mint text-avatar-mint-on',
  'bg-avatar-teal text-avatar-teal-on',
  'bg-avatar-sky text-avatar-sky-on',
  'bg-avatar-blue text-avatar-blue-on',
  'bg-avatar-pink text-avatar-pink-on',
] as const;

/** The same name always gets the same colour. */
function colourFor(name: string): string {
  let hash = 0;
  for (const char of name.trim().toLowerCase()) hash = (hash * 31 + char.charCodeAt(0)) % 9973;
  return COLOURS[hash % COLOURS.length] ?? COLOURS[0];
}

/** Initial avatar (data-saver friendly, DS10). */
export function Avatar({name, className}: AvatarProps) {
  const initial = name.trim().charAt(0).toUpperCase() || '?';
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-pill text-title-sm shadow-outline',
        colourFor(name),
        className
      )}
    >
      {initial}
    </span>
  );
}
