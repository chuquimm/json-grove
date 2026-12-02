# Security Policy

## Supported Versions

Security fixes are applied to the latest release on `main`.

| Version                 | Supported |
| ----------------------- | --------- |
| Latest release (`main`) | Yes       |
| Older releases          | No        |

## Reporting a Vulnerability

Do **not** open a public GitHub issue for security vulnerabilities.

Please report vulnerabilities privately using [GitHub Private Vulnerability Reporting](https://github.com/chuquimm/json-grove/security/advisories/new).

Include as much detail as possible:

- Affected version, OS, and runtime mode (local Node or Docker)
- Steps to reproduce or a minimal proof of concept
- Potential impact and any suggested remediation

Reports are reviewed on a best-effort basis, with an initial acknowledgment target within 7 days and coordinated disclosure once a fix is ready.

## Scope

The following areas are in scope:

- Bypassing loopback binding, `Host`/`Origin` validation, or bearer token authentication
- Reading, listing, watching, or writing files outside `JGROVE_ROOTS` (including path traversal or symlink escapes)
- Cross-site scripting (XSS), HTML injection, or CSP bypasses triggered by untrusted JSON/JSONL content
- Unintended network requests or loading of remote URLs embedded in JSON data
- Data corruption or unsafe file handling during atomic writes and `.bak` creation
- CLI token storage permissions (`~/.config/json-grove/token`) and Docker container hardening
- Supply-chain or release pipeline weaknesses in `.github/workflows/`

The following are out of scope:

- Threats requiring a local attacker who already has arbitrary code execution or direct read/write access under the same OS user account
- Exposure caused by intentionally binding the server to a non-loopback interface or disabling container/firewall isolation

## Threat Model Summary

`json-grove` assumes that the user opens untrusted `.json` and `.jsonl` files locally while running a web browser that also visits untrusted websites:

1. **Untrusted websites in other browser tabs**: mitigated by binding to `127.0.0.1`, enforcing loopback `Host` and `Origin` allowlists (blocking DNS rebinding and CSRF), and requiring a per-session 256-bit bearer token passed via URL fragment (`#token=...`) and verified with constant-time comparison.
2. **Malicious JSON/JSONL file content**: mitigated by rendering all values strictly as text (never `v-html`/`innerHTML`), enforcing a strict Content Security Policy (`script-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`), and never fetching remote URLs found in JSON data.
3. **Filesystem escape and accidental data loss**: mitigated by validating every requested path lexically and via `realpath` against `JGROVE_ROOTS`, enforcing file size limits (`JGROVE_MAX_BYTES`), restricting supported file extensions, and writing edits atomically with a `.bak` backup.
4. **Supply-chain compromise**: mitigated by exact dependency pinning, a 3-day `minimumReleaseAge` in pnpm and Renovate, SHA-pinned GitHub Actions, CodeQL and OpenSSF Scorecard analysis, and npm OIDC trusted publishing with provenance.
