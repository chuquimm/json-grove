# json-grove: rules for every contributor and agent

## Commands

- `mise install`, then `pnpm install`
- `mise run check`: lint, typecheck, unit tests and build. It must pass before you hand anything over.
- `mise run e2e`: builds, then runs the Playwright tests in `e2e/` for the `en` and `es` locales.

## Code style

- All code, names, commit messages and file names are in English.
- No comments that explain what code does. Make the code readable instead. A one-line comment is allowed only for a non-obvious _why_.
- Atomic files: one component, composable or function group per file. Tests sit next to their subject as `*.test.ts`.
- Vue: `<script setup lang="ts">`, Composition API, no Options API, no Pinia, no vue-router.
- Never use `v-html` or `innerHTML`. Render JSON values as text only.
- Never load remote URLs found in JSON data (images, links, fonts). No CDNs and no telemetry.
- TypeScript strict mode, erasable syntax only (no `enum`, no `namespace`), and relative imports with the `.ts` extension.

## Architecture

- `contracts/`: types and constants shared by the server and the UI. Treat them as read-only unless your task says otherwise.
- `server/`: Hono on Node. The security middleware in `server/security/` and the file helpers in `server/files/` are owned by the maintainer. Do not weaken them.
- `src/features/<name>/`: one folder per feature, with its components, composables, tests and `locales/en.json` + `locales/es.json`.
  - A feature imports only from `src/shared/`, `src/i18n/` and `#contracts/*`, never from another feature.
- `src/shared/`: the API client (`shared/api`), session handling, and the shared current-file state (`shared/state/use-current-file.ts`).
- `src/app/locales/`: app-wide messages under the `app.` namespace.

## i18n

- Every user-facing string goes through `useI18n().t()`.
- The keys of a feature are namespaced by its folder name: `t('editor.save')` reads `src/features/editor/locales/<locale>.json`.
- `en.json` and `es.json` must have identical keys. A unit test enforces this.
- Error codes from the API map to `app.errors.<code>`.

## UI

- Dark only, on Tailwind v4 tokens from `src/styles/main.css`:
  - `bg-canvas`, `bg-surface`, `bg-raised`, `border-border`
  - `text-fg`, `text-muted`
  - `text-accent` / `bg-accent` (green `#22C55E`), `accent-soft`
  - `danger`, `warning`, `info`
- Fonts: `font-sans` (Fira Sans) for the UI, `font-mono` (Fira Code) for JSON, paths and values.
- Icons come from `@lucide/vue` only, never emoji.
- Every clickable element gets `cursor-pointer`, a visible hover state and `transition-colors duration-200`. Hover effects must not shift the layout.
- Keyboard: a visible focus ring (global `:focus-visible`), logical tab order, and `aria-label` on icon-only buttons.
- Text contrast is at least 4.5:1. Never rely on color alone to convey state.

## Dependencies

- Versions are pinned exactly. Do not add a dependency unless your task allows it.
- pnpm refuses releases younger than 3 days (`minimumReleaseAge`). Do not bypass that.
