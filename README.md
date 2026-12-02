# json-grove

[![CI](https://github.com/chuquimm/json-grove/actions/workflows/ci.yml/badge.svg)](https://github.com/chuquimm/json-grove/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://api.scorecard.dev/projects/github.com/chuquimm/json-grove/badge)](https://scorecard.dev/viewer/?uri=github.com/chuquimm/json-grove)

[Español](README.es.md)

A local-first JSON and JSONL explorer and editor you open straight from the terminal.

`json-grove` inspects, filters, and edits `.json` and `.jsonl` files on your machine through a local browser UI — no cloud uploads, no telemetry, and no remote content.

## Install

Requires Node.js >= 26.14.0.

```bash
npm i -g json-grove
```

Or with pnpm:

```bash
pnpm add -g json-grove
```

## Usage

Open a file or folder from the terminal with `jgrove` (alias: `json-grove`):

```bash
# Open a JSON or JSONL file
jgrove file.json

# Open a folder (defaults to the current directory when omitted)
jgrove ./folder

# Force a local Node server instead of Docker
jgrove file.json --local

# Use a custom port (defaults to JGROVE_PORT or 47615)
jgrove file.json --port 47620

# Print the launch URL instead of opening the browser
jgrove file.json --no-open
```

If a server is already running on the target port, `jgrove` reuses it. Otherwise it starts the Docker service when available, or falls back to a detached local Node server.

## Docker

`json-grove` can run as an always-on local Docker container bound exclusively to loopback at `127.0.0.1:47615`.

When Docker Compose is available, running `jgrove` starts the container automatically (unless `--local` is passed) and mounts your configured `JGROVE_ROOTS` at the same absolute path inside the container. You can also manage the container directly:

```bash
docker compose up -d
docker compose down
```

The container runs as the non-root `node` user with a read-only root filesystem, dropped Linux capabilities (`cap_drop: [ALL]`), `no-new-privileges`, a PID limit, and a `/api/health` healthcheck.

## Configuration

| Variable           | Default                                                               | Description                                                                                               |
| ------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `JGROVE_ROOTS`     | Current working directory (`$HOME/dev` or `$HOME` in CLI Docker mode) | Path-delimiter-separated list of allowed root directories                                                 |
| `JGROVE_PORT`      | `47615`                                                               | Port for the local HTTP/WebSocket server                                                                  |
| `JGROVE_POLL`      | `0`                                                                   | Set to `1` to enable polling for live file watching (useful in Docker on macOS/Windows or network mounts) |
| `JGROVE_MAX_BYTES` | `52428800` (50 MiB)                                                   | Maximum file size allowed for reading and writing, in bytes                                               |

## Security model

`json-grove` is built to safely inspect untrusted local JSON files without exposing your filesystem to other tabs or your network:

- **Loopback only**: the server binds to `127.0.0.1` (and Docker publishes on `127.0.0.1:47615` only), never exposing the service to the LAN.
- **Host and Origin validation**: every HTTP and WebSocket request must carry a loopback `Host` header for the configured port and, when present, a matching loopback `Origin` header, blocking DNS rebinding and cross-origin requests.
- **Per-session bearer token in the URL fragment**: authentication uses a 256-bit random token passed via the URL fragment (`#token=...`), so it is never sent in HTTP request paths or referrers. API calls authenticate with `Authorization: Bearer <token>` and constant-time comparison.
- **Root allowlist with `realpath`**: every file and directory path is resolved both lexically and via `realpath` against `JGROVE_ROOTS`, blocking path traversal and symlinks that escape allowed roots.
- **Atomic writes with `.bak` backups**: before overwriting a file, `json-grove` copies the original to `<file>.bak`, writes the new content to a temporary file with the original file mode, flushes it, and atomically renames it into place.
- **Strict Content Security Policy**: responses set `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'none'`, along with `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, `Cross-Origin-Resource-Policy: same-origin`, `Cross-Origin-Opener-Policy: same-origin`, and `X-Frame-Options: DENY`.
- **No telemetry and no remote content**: fonts and assets are bundled locally, there are no CDNs or analytics, and JSON values are rendered strictly as text (never HTML) without fetching remote URLs found in data.

For vulnerability reporting and the full threat model, see [SECURITY.md](SECURITY.md).

## Development

Tool versions are managed with [mise](https://mise.jdx.dev/).

```bash
mise install
pnpm install

# Start the dev server and Vite UI
mise run dev

# Run lint, typecheck, unit tests, and build
mise run check

# Build and run Playwright end-to-end tests (en and es locales)
mise run e2e
```

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) before opening a pull request.

## License

[MIT](LICENSE) © 2026 Marcos Chuquicondor
