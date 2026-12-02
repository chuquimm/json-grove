# Task 02: JSON editor

Read `AGENTS.md` first. Branch: `feat/editor`.

## Goal

The main area shows the current file in `vanilla-jsoneditor` with tree, text and table modes, edits it safely, and saves with a button or Ctrl/Cmd+S.

## Scope: you may only create or edit

- `src/features/editor/**`
- `e2e/editor.spec.ts`
- `package.json` and `pnpm-lock.yaml`, only to add `lossless-json@4.3.4`

## Requirements

1. `JsonEditor.vue` (keep that name) creates the editor in `onMounted` with `createJSONEditor` and destroys it in `onBeforeUnmount`. Wrap the imperative API in `use-json-editor.ts`.
2. Data comes from `useCurrentFile()` in `src/shared/state/use-current-file.ts`:
   - Feed `state.content` as `{ text }` content.
   - Call `updateContent(text)` on change.
   - When `state.path` changes, replace the content without breaking undo.
3. Numbers must not lose precision:
   - Use `parser: LosslessJSONParser`, built from `lossless-json` `parse`/`stringify`.
   - Add a unit test showing that `12345678901234567890` survives a tree-mode edit and save round trip.
4. JSONL (`.jsonl` files):
   - Show the file as an array: one line becomes one element, so tree and table modes work.
   - Serialize back to one compact JSON value per line, preserving the trailing newline policy.
   - Put the pure functions in `jsonl-codec.ts`, with tests that cover empty lines, invalid lines and big numbers.
5. Toolbar (`EditorToolbar.vue`):
   - The file path in `font-mono` (truncated in the middle, full path in `title`).
   - An unsaved-changes indicator with icon and text, not color alone.
   - The save button: disabled while clean, while saving, or while the editor reports invalid content.
   - A mode hint.
6. Banners (`EditorBanner.vue`):
   - API errors through `t('app.errors.<code>')`.
   - When `state.changedOnDisk` is true, a warning with two actions: "Reload from disk" (`discardAndReload`) and "Keep my version". On "Keep my version", saving yields a conflict, so explain it in the banner.
7. Empty state when no file is open: `t('app.emptyState', { command: 'jgrove file.json' })`, with the command in `font-mono`.
8. Theme:
   - Import `vanilla-jsoneditor/themes/jse-theme-dark.css` and add the class `jse-theme-dark` to the container.
   - Override the `--jse-*` variables in a scoped style so the editor uses our tokens:
     - background `surface`
     - panels `raised`
     - borders `border`
     - accent green `#22C55E`
     - the font `Fira Code`
9. Warn before closing the tab with unsaved changes (`beforeunload`).
10. All strings live in `src/features/editor/locales/{en,es}.json`. Remove the placeholder key.

## Tests

- Unit tests: `jsonl-codec`, the lossless round trip, and the save shortcut handler.
- `e2e/editor.spec.ts`:
  - Copy `e2e/fixtures/sample.json` to `e2e/fixtures/tmp-editor-<random>.json` before each test, and delete it afterwards.
  - Open the copy with `openApp(page, name)`.
  - Edit in text mode, press the save shortcut, and assert the file on disk changed.
  - Assert the dirty indicator appears and then disappears.

## Done when

`mise run check` and `mise run e2e` pass.
