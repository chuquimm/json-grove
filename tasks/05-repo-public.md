# Task 05: Public repository hygiene and supply chain

Read `AGENTS.md` first. Branch: `chore/repo`.

## Goal

Make the repo ready to be public on GitHub as `chuquimm/json-grove` and published to npm as `json-grove`, with a strong supply-chain posture.

## Scope: you may only create or edit

- `README.md` (English) and `README.es.md` (Spanish)
- `LICENSE`: MIT, © 2026 Marcos Chuquicondor
- `SECURITY.md`
- `CONTRIBUTING.md`: short, and points to `AGENTS.md`
- `.github/**`
- `renovate.json`
- `package.json`: only the metadata fields `repository`, `bugs`, `homepage` and `publishConfig` (`{ "access": "public", "provenance": true }`), plus removing `"private": true`. Touch nothing else.

## Requirements

1. README:
   - What it is: a local-first JSON/JSONL explorer and editor opened from the terminal.
   - Install with `npm i -g json-grove` or `pnpm add -g json-grove`.
   - Usage: `jgrove file.json`, `jgrove ./folder`, `--local`, `--port`.
   - Docker: always on, at `127.0.0.1:47615`.
   - Configuration: `JGROVE_ROOTS`, `JGROVE_PORT`, `JGROVE_POLL` and `JGROVE_MAX_BYTES`.
   - A security model section: loopback only, Host/Origin checks, per-session token in the URL fragment, root allowlist with realpath, atomic writes with `.bak`, strict CSP, no telemetry, no remote content.
   - Development with mise.
   - No badges that point to services that do not exist yet. CI and OpenSSF Scorecard badges are fine.
2. `SECURITY.md`: supported versions, how to report (GitHub private vulnerability reporting), what is in scope, and the threat model summary.
3. Workflows. Pin every action to a full commit SHA, with the version as a trailing comment, and look up real SHAs with `gh api repos/<owner>/<repo>/git/ref/tags/<tag>`. Default `permissions: contents: read` everywhere.
   - `ci.yml` (push and pull_request):
     - `jdx/mise-action` to install the tools.
     - `pnpm install --frozen-lockfile`, then `pnpm check`.
     - `pnpm exec playwright install --with-deps chromium`, then `pnpm e2e`.
   - `release.yml`, on `v*` tags:
     - `environment: release`, with `id-token: write` only on that job.
     - npm trusted publishing (OIDC) with provenance, and no `NPM_TOKEN`.
     - Run `pnpm check` before `npm publish`.
   - `codeql.yml` for JavaScript/TypeScript.
   - `scorecard.yml`, the OpenSSF Scorecard action.
   - Never use `pull_request_target`.
4. `renovate.json`:
   - Extends `config:recommended`.
   - `minimumReleaseAge: "3 days"`.
   - `rangeStrategy: "pin"`.
   - Groups: vue+vite+vitest, lint, playwright, and github-actions with digest pinning.
   - Majors require dashboard approval.
5. `.github/ISSUE_TEMPLATE/bug_report.yml` and `feature_request.yml`, short, plus `pull_request_template.md` with a checklist (`mise run check`, i18n en+es, no new deps without reason).

## Done when

- `mise run check` passes. Lint includes markdown and yaml.
- The workflows parse. Validate them with `actionlint` if it is available through mise (`mise x actionlint -- actionlint`), and say whether you could.
