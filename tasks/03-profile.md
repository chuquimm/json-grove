# Task 03: Data profile panel ("what data is here?")

Read `AGENTS.md` first. Branch: `feat/profile`.

## Goal

The right panel explains the structure of the current file at a glance:

- which fields exist
- their types
- how often each field is present or null
- example values
- inconsistencies between records

This is json-grove's key differentiator, and it is built for people who prepare JSON for AI agents.

## Scope: you may only create or edit

- `src/features/profile/**`
- `e2e/profile.spec.ts`
- New fixtures `e2e/fixtures/profile-*.json` and `*.jsonl`

## Requirements

1. Pure profiler in `profile-value.ts`, with no Vue imports:
   - Input: a parsed JSON value. For JSONL, the array of line values.
   - Output: a `Profile` with a summary (record count when the root is an array, max depth, total field paths) and one `FieldProfile` per normalized path.
     - Array indices collapse to `[]`, for example `items[].tags[]`.
   - `FieldProfile`:
     - `path`
     - `types` (counts for `string`, `number`, `boolean`, `null`, `object`, `array`)
     - `present`
     - `parentCount`, so the UI can compute presence %
     - `nullCount`
     - `examples`: up to 3 distinct primitives, each truncated to 80 chars
     - `distinct`: counted up to 1000, then reported as `1000+`
     - `number`: min and max
     - `string`: min and max length
   - Inconsistency flags:
     - `mixedTypes`: more than one non-null type
     - `optional`: presence below 100%
     - `alwaysNull`
   - Guard against prototype pollution: key paths go into a `Map`, never into plain objects.
   - Limit depth to 64 and stop gracefully beyond it.
2. Run the profiler in a Web Worker (`profile.worker.ts`, imported with Vite `?worker`) so large files do not block the UI.
   - Parse `state.content` in the worker. Use JSONL line parsing when `state.path` ends with `.jsonl`.
   - Debounce by 300 ms.
   - Ignore stale results with a request id.
3. UI:
   - `ProfilePanel.vue` (keep the name) shows a summary header and then a field list.
     - Sort options: path, presence, or issues first.
     - A text filter.
   - `ProfileFieldRow.vue` shows:
     - the path in `font-mono`
     - type badges with a text label and a color (string=info, number=accent, boolean=warning, null=muted, object/array=fg)
     - a presence bar with %
     - a null %
     - examples on expand
     - a warning icon with text for flags
   - A copy-path button with an `aria-label`. Copy it in a JSONPath-like form, `$.items[*].tags`.
   - Empty, loading and invalid-JSON states.
4. All strings live in `src/features/profile/locales/{en,es}.json`. Remove the placeholder key. Use pluralization where counts are shown.

## Tests

- Thorough unit tests for `profile-value.ts`:
  - nested arrays of objects
  - optional fields
  - mixed types
  - nulls
  - JSONL arrays
  - depth limit
  - `__proto__` keys staying harmless
  - distinct cap
- `e2e/profile.spec.ts`: open a fixture and assert that the panel lists the expected paths, presence % and a mixed-types warning.

## Done when

`mise run check` and `mise run e2e` pass.
