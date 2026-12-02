# Contributing to json-grove

Thank you for your interest in contributing.

Before making changes, read [AGENTS.md](AGENTS.md). It defines the project's architecture, code style, i18n rules (`en` and `es` parity), UI constraints, and dependency policy.

## Setup

```bash
mise install
pnpm install
```

## Checks

Run the full verification suite before opening a pull request:

```bash
mise run check
mise run e2e
```

## Guidelines

- Keep pull requests focused and use small [Conventional Commits](https://www.conventionalcommits.org/) in English.
- Keep `en.json` and `es.json` locale keys in sync for any user-facing text.
- Do not add new dependencies without a clear justification; all versions must be pinned exactly.
- Report security issues privately via [SECURITY.md](SECURITY.md), never in public issues or pull requests.
