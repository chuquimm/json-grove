# Task 01: CLI `jgrove` and Docker

Read `AGENTS.md` first. Branch: `feat/cli-docker`.

## Goal

`jgrove [path]` opens json-grove in the browser on a file or folder. It reuses a server that is already running (Docker or local) and starts one when none is.

## Scope: you may only create or edit

- `cli/**`
- `docker/**`, `compose.yaml`, `.dockerignore`
- `mise.toml`: add only the `docker:up` and `docker:down` tasks
- `e2e/cli.spec.ts`, only if it is useful

## Behavior

1. Arguments, using `citty` (already installed):
   - `jgrove [path]`. The path defaults to the current directory.
   - `--local` forces a local Node server instead of Docker.
   - `--port <n>`. The default is `JGROVE_PORT` or `47615`.
   - `--no-open` prints the URL instead of opening the browser.
2. Resolve the path with `realpath`. It must exist and be a directory or a `.json`/`.jsonl` file. Otherwise exit with code 1 and a clear message.
3. Token:
   - Read it from `~/.config/json-grove/token`.
   - If the file is missing, create it with `crypto.randomBytes(32).toString('base64url')`, mode `0600`, with the directory at mode `0700`.
   - Pass it to any server the CLI starts as `JGROVE_TOKEN`.
4. Find a running server:
   - `GET http://127.0.0.1:<port>/api/health` with a 500 ms timeout.
   - If it is up, call `GET /api/roots` with `Authorization: Bearer <token>`.
   - If the target path is outside every root, exit 1 and explain how to widen `JGROVE_ROOTS`.
5. If no server is running:
   - If Docker is available (`docker compose version`) and `--local` was not given, run `docker compose -f <package>/compose.yaml up -d`.
     - Find `compose.yaml` relative to the CLI file through `import.meta.url`, so it also works from `dist/cli/main.js`.
     - Pass `JGROVE_TOKEN`, `JGROVE_PORT` and `JGROVE_ROOTS` in the environment.
     - `JGROVE_ROOTS` defaults to `$HOME/dev` if that exists, otherwise `$HOME`.
   - Otherwise spawn a detached local server: `node <package>/dist/server/main.js`, or `server/main.ts` when running from source. Use `JGROVE_ROOTS` set to the path (or its parent directory for files) and `stdio: 'ignore'`, then `unref()`.
   - Poll the health endpoint for up to 15 s.
6. URL:
   - `http://localhost:<port>/#token=<token>&file=<abs>` for files.
   - `http://localhost:<port>/#token=<token>&dir=<abs>` for folders.
   - Use the keys from `contracts/query.ts`. Open it with `open`.
7. `cli/main.ts` starts with `#!/usr/bin/env node` and stays tiny. Put the logic in atomic files:
   - `resolve-target.ts`
   - `token-store.ts`
   - `server-probe.ts`
   - `start-docker.ts`
   - `start-local.ts`
   - `build-launch-url.ts`

## Docker

- `docker/Dockerfile`:
  - Multi-stage on `node:26-slim`.
  - Install pnpm with corepack, the version from `packageManager`.
  - Run `pnpm install --frozen-lockfile`, then `pnpm build`, then prune to production dependencies.
  - The final image holds `dist/` and production `node_modules` only.
  - Runs as `USER node` with a `HEALTHCHECK` on `/api/health`, and `CMD ["node","dist/server/main.js"]`.
- `compose.yaml`, service `json-grove`:
  - Port `127.0.0.1:${JGROVE_PORT:-47615}:47615`.
  - Environment: `JGROVE_HOST=0.0.0.0`, `JGROVE_PORT=47615`, `JGROVE_TOKEN`, `JGROVE_ROOTS`, and `JGROVE_POLL=${JGROVE_POLL:-0}`.
  - Volume `${JGROVE_ROOTS}:${JGROVE_ROOTS}:rw`, so the same absolute path exists inside the container.
  - Hardening: `read_only: true`, `tmpfs: [/tmp]`, `cap_drop: [ALL]`, `security_opt: [no-new-privileges:true]`, `pids_limit: 128`, `restart: unless-stopped`, `init: true`.
- If the published host port differs from 47615, the server's Host check fails. Keep host and container ports equal: use `${JGROVE_PORT:-47615}` on both sides and also set `JGROVE_PORT` inside.

## Tests

- Unit tests for `resolve-target`, `build-launch-url` and `token-store`. Use a temp `HOME` and check the file modes.
- Manually verify `docker compose up -d --build` and `node cli/main.ts e2e/fixtures/sample.json --no-open`. Paste the output in your final summary.

## Done when

- `mise run check` passes, and the manual verification above works.
- Report anything you could not verify, such as file-change events inside Docker on macOS. In that case recommend whether `JGROVE_POLL=1` should be the default.
