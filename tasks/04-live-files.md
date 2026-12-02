# Task 04: Live reload and file sidebar

Read `AGENTS.md` first. Branch: `feat/live-files`.

## Goal

- The left sidebar browses the allowed roots and opens `.json`/`.jsonl` files.
- When a file changes on disk, for example because an agent is writing it, the UI updates live without losing unsaved edits.

## Scope: you may only create or edit

- `server/live/chokidar-watcher.ts` and its test
- `server/live/socket-server.test.ts`
- In `server/main.ts`, only the line that creates the watcher. Use `createChokidarWatcher(config, hub)` instead of `createNoopWatcher()`.
- `src/features/files/**`
- `e2e/files.spec.ts`

## Server

1. `createChokidarWatcher(config, hub): FileWatcher` using `chokidar` (already installed, v6):
   - `track(path)` adds the file to a watched set, capped at 50 with the least recently tracked evicted first.
   - Use `usePolling: config.poll` with `interval: 500`, and `awaitWriteFinish` at about 150 ms.
   - On `change` or `add`: read the file, hash it with `server/files/hash-content.ts`, and publish `{ type: 'file:changed', path, hash, modifiedAt }`.
   - On `unlink`: publish `file:removed`.
   - `close()` closes chokidar.
2. Tests:
   - The watcher, against a temp directory.
   - The socket server: it must reject a wrong `Host`, a wrong `Origin` and a missing or wrong token (subprotocol `token.<token>`), and accept a valid client that then receives published events.
   - These are security tests. Do not change `socket-server.ts` itself. If you think it has a bug, describe it in your summary.

## Client

1. `use-live-events.ts`:
   - Connect to `WS_PATH` with protocols `[WS_PROTOCOL, WS_TOKEN_PROTOCOL_PREFIX + token]`, taking the token from `readSessionToken()`.
   - Reconnect with backoff from 1 s up to 30 s.
   - Call `useCurrentFile().handleDiskChange(path, hash)` on `file:changed`.
   - Expose a `connected` ref.
2. `FileSidebar.vue` (keep the name):
   - Load `filesApi.roots()`.
   - The start folder is `readSession().initialDirectory`, else the folder of `initialFile`, else the first root.
   - Show a breadcrumb for the current folder (go up, but never above a root) and the entries list.
     - Folders first, each with an icon.
     - Files show their size in human units.
     - The active file is highlighted with `accent-soft` and `aria-current`.
   - Keyboard navigable, with list semantics and visible focus.
   - Opening a file while there are unsaved edits asks for confirmation with a translated message.
   - Mount `use-live-events` here, and show a small connection indicator (dot plus text) at the bottom.
3. All strings live in `src/features/files/locales/{en,es}.json`. Remove the placeholder key.

## Tests

- Unit tests for the pure helpers: size formatting, breadcrumb segments limited to roots, and the backoff.
- `e2e/files.spec.ts`:
  - Navigate and open `sample.json` from the sidebar.
  - Create `e2e/fixtures/tmp-live-<random>.json`, open it, and rewrite it from the test with `fs`.
  - Assert that the editor content updates without a reload, then clean up.
  - The editor belongs to another task. Assert through the profile or editor text only if it exists. Otherwise assert on the network or WebSocket event with `page.waitForEvent('websocket')`.

## Done when

`mise run check` and `mise run e2e` pass.
