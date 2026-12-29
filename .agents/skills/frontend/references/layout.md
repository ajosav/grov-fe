# Layout, dependency rules and shared code

_Part of the `frontend` skill. **[enforced]** = checked by ESLint, `check:arch`, typecheck, hooks or CI._

## Layout

Apps are grouped by domain: pages in `app/pages/<area>/`, route layouts in `app/layouts/`, and app-local code next to it in `app/components/<domain>/` and `app/lib/<domain>/`. A new domain gets one folder in each place, never a new top-level folder.

```
apps/
  website/  app/root.tsx · app/pages/* · app/site/{sections,parts}/* · site.css · site-behaviour.ts
  app/      app/root.tsx · app/routes.ts · app/paths.ts · app/pages/** · app/layouts/** · app/components/<domain>/* · app/lib/<domain>/*
  admin/    app/root.tsx · app/routes.ts · app/paths.ts · app/pages/** · app/layouts/** · app/components/<domain>/* · app/lib/<domain>/* · app/stores/*
libs/
  models/     lib/generated/api.ts (OpenAPI) · schemas.ts (aliases) · errors.ts · auth.ts · config.ts · permission-keys.generated.ts
  ui/         styles.css · tokens.css · lib/styles/* · lib/components/* · lib/theme/* · lib/utils/*
  api/        client.ts · errors.ts · device.ts · endpoints/<resource>.ts · query-keys.ts · api-provider.tsx
  hooks/      lib/api/<resource>.ts · lib/util/use-*.ts
  store/      create-store.ts · <name>-store.ts
  shared/     providers/* · auth/* · layout/* · errors/*
  test-utils/ setup.ts · lib/render.tsx · lib/fixtures.ts
tools/scripts/  check-architecture.ts · new-resource.ts · generate-permissions.ts · sync-tokens.mjs
```

## Allowed dependencies

Internal libraries **[enforced: `@nx/enforce-module-boundaries` via project tags]**:

| From (tag)                                                    | May import                    | May not import    |
| ------------------------------------------------------------- | ----------------------------- | ----------------- |
| apps (`type:app`)                                             | every lib                     | another app       |
| `@pikazz/shared` (`type:feature`)                             | hooks, api, store, ui, models | apps              |
| `@pikazz/hooks`, `@pikazz/api`, `@pikazz/store` (`type:data`) | each other, models            | ui, shared        |
| `@pikazz/ui` (`type:ui`)                                      | models                        | data libs, shared |
| `@pikazz/models` (`type:util`)                                | nothing                       | everything        |

Third-party side **[enforced: `check:arch` lib-purity]**:

| Lib              | May not import                                                                                                                                                                      |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@pikazz/models` | react, react-router, TanStack, axios, zustand, radix-ui                                                                                                                             |
| `@pikazz/ui`     | react-router, TanStack Query, axios, zustand (primitives stay router- and data-agnostic; links come in through `asChild` or a `link` prop). TanStack Table is allowed (`DataTable`) |
| `@pikazz/api`    | react-router, zustand, radix-ui                                                                                                                                                     |
| `@pikazz/store`  | react-router, TanStack, axios, radix-ui                                                                                                                                             |

- Import a library only through its public index (`@pikazz/ui`, never `@pikazz/ui/src/...`); the two CSS entry points `@pikazz/ui/styles.css` and `@pikazz/ui/tokens.css` are the exceptions **[enforced: `check:arch` deep-import]**. No relative import into another project.
- Libraries are consumed from source (`exports` → `src/index.ts`); there is no library build step. Every public symbol is exported from the lib's `index.ts`; anything not exported there is private.

## Where code goes

| Code                                                            | Home                                                                                   |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Visual primitive with no data (button, field, dialog, chip)     | `@pikazz/ui` → `lib/components`                                                        |
| Pure formatting helper (money, phone, dates)                    | `@pikazz/ui` → `lib/utils` (tested)                                                    |
| Type, constant, error code, config value                        | `@pikazz/models`                                                                       |
| Function that calls an endpoint                                 | `@pikazz/api` → `endpoints/<resource>.ts`                                              |
| Hook reading or writing server data                             | `@pikazz/hooks` → `lib/api/<resource>.ts`                                              |
| Client-only state shared across screens                         | `@pikazz/store`                                                                        |
| Feature used by two or more apps (auth screens, guards, shells) | `@pikazz/shared`                                                                       |
| Component used by two or more apps                              | promote it to `@pikazz/ui` (generic) or `@pikazz/shared` (auth/layout) — never copy it |
| Page, or a component only one app uses                          | that app (`app/pages/**`, `app/components/<domain>/*`)                                 |

## Helpers and shared code

- Default home for a helper is **the file or app that needs it**. Promote it to a lib only when a second app needs the same thing. There are no `utils/` dumping grounds in apps; name files by what they do (`money.ts`, `route-access.ts`).
- Before writing a helper or component, search the libs for it. A second copy is a bug: move the first to the right lib and import it from both. Copying a component into another app, or forking a `@pikazz/ui` / `@pikazz/shared` component under a local name, also fails `check:arch` **[component-reuse]** — configure the shared component with a prop or variant instead (see `components.md`).
- Promoting is a move, not a duplicate: update every import, delete the app-local file, export it from the lib's `index.ts`, and add its test (and gallery entry, for `@pikazz/ui`). Keep the lib free of app data: data comes in as props.
- Money, phone and date helpers are shared and tested, and the only way to do those operations: `formatNaira`, `toE164Nigeria`, `formatNigerianPhone`; dates with `date-fns`/`Intl` in `Africa/Lagos`.
- Prefer a plain function to a hook, and a hook to a context. Add a React context only for app-wide dependencies (API, theme, query client).
