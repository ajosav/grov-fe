# Styling: tokens, type, dark mode

_Part of the `frontend` skill. **[enforced]** = checked by ESLint, `check:arch`, typecheck, hooks or CI._

## Sources

- Tokens: `../requirements/design/system/tokens.json` → generated `tokens.css` + `tailwind.css` → copied into `libs/ui/src/lib/styles/` by `yarn sync:tokens`. Never edit the copies; change tokens.json, regenerate, sync.
- Design system v2 (Figma "Pikazz DS v2") sits on top: `brand-overrides.css` holds its colours, elevation, radii and Inter for light and dark; `pikazz.css` holds its type scale and utilities. Edit those two until v2 lands in tokens.json.
- Visual rules and screens: `../.claude/skills/pikazz-design/SKILL.md`; Figma "Pikazz DS v2" is the master. Admin screens aren't designed: same tokens, calmer surfaces, dense tables.

## Tokens only

No Tailwind palette colours (`bg-gray-100`, `text-white`) **[enforced: ESLint]**; no hex, `rgb()` or `hsl()` in class names or inline styles **[enforced: `check:arch` token-colors]**.

| Need                                | Class                                                                                                                                                                                                                                                            |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page / card / raised / sunken       | `bg-canvas` `bg-surface` `bg-surface-raised` `bg-surface-sunken`                                                                                                                                                                                                 |
| Text / muted / on dark panel        | `text-ink` `text-ink-muted` `text-on-night` `text-on-night-muted`                                                                                                                                                                                                |
| Main action                         | `bg-primary text-primary-foreground` (+ `hover:bg-primary-hover`): ink, white in dark                                                                                                                                                                            |
| Accent, once per screen             | `bg-flame text-on-bright` (`<Button variant="accent">`) — never white text on flame                                                                                                                                                                              |
| Strong secondary / dark panel       | `bg-night text-on-night`                                                                                                                                                                                                                                         |
| Lines                               | `border-line` `border-line-strong`; cards and fields use a shadow ring (`shadow-glass`, `shadow-input`), not a border                                                                                                                                            |
| Destructive fill / error text       | `bg-danger-base` / `text-danger`                                                                                                                                                                                                                                 |
| Icon and illustration tiles         | `bg-tile-{peach,butter,sky,lilac,mint,pink}`                                                                                                                                                                                                                     |
| A service's own band or header only | `bg-service-{shop,packages,cooked,bulk,savings,invest,market-day,meat}` with `text-service-*-on`                                                                                                                                                                 |
| Status                              | `bg-leaf-tint text-leaf-strong` (locked, paid, delivered) · `bg-palm-tint text-palm-strong` (estimate, warning) · `bg-flame-tint text-flame-strong` (changed, selected) · `bg-sky-tint text-sky-strong` (info) · `bg-danger-tint text-danger` (real errors only) |
| Focus                               | `focus-visible:ring-4 ring-flame/16` or the global `:focus-visible` outline                                                                                                                                                                                      |

Green is status only; crimson only for real errors; budget overage is neutral (non-negotiable 1).

## Type, space, shape

- Type scale utilities only: `text-display-xl/lg`, `text-money-xl/lg/md` (large amounts), `text-title-lg/md/sm`, `text-body-lg`, `text-body`, `text-body-sm`, `text-label`, `text-chip`, `text-money`. No arbitrary `text-[17px]`.
- One typeface, Inter, regular to semi bold (never bold or extra bold). Running text 16px (`text-body`); chips 12px medium; sentence case everywhere.
- Money and counts use tabular figures (`<Money>` or `tabular`).
- Spacing on Tailwind's 4px scale; radius `rounded-xs/sm/md/lg/xl/pill` (8, 12, 16, 24, 32); shadows `shadow-input`, `shadow-badge`, `shadow-glass` (cards), `shadow-raised` (menus), `shadow-modal`, `shadow-float`. On the canvas use `bg-line` for tracks and skeletons: `surface-sunken` is the same grey in light.
- Breakpoints (D40): `sm` 600 · `md` 744 · `lg` 1024 · `xl` 1280. Phone first; extra width adds columns or list + detail; never a stretched phone layout. Check 360px.

## Dark mode

`<html data-theme="dark">` swaps every token, so components need no `dark:` colour variants. `ThemeProvider` (light · device · dark) applies it, remembers it per browser and `AppProviders` saves it to the account (`PATCH /v1/me {theme}`). `themeInitScript` in each `root.tsx` applies it before first paint. Use `dark:` only for non-colour differences. Every screen is checked in both themes before merge.

## Motion

Short and purposeful (`anim-fade`, `anim-pop`, `anim-sheet`, `duration-150`). Respect `prefers-reduced-motion` (tokens shorten durations; add `motion-reduce:` for anything looping).
