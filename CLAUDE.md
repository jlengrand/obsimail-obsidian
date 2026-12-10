# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Git workflow (mandatory)

**Never commit or push to `main`.** Create a feature branch, commit there, push, and open a pull request with `gh pr create`. Never merge or push straight to `main`, even for doc-only changes.

## Obsidian developer policies (mandatory)

This is an Obsidian community plugin and must follow the Obsidian developer policies: https://docs.obsidian.md/community-directory/developer-policies. Read them before adding features, network calls, settings, or telemetry, and re-check them when changing anything that touches the vault, network access, or user data.

## Manifest naming (mandatory)

The `name` in `manifest.json` must follow https://docs.obsidian.md/manifest#name. Check any name change against those rules before submitting.

## Public repository

This repository is public. Do not document internal services, infrastructure, backend APIs, secrets, or operational details here, and do not add them to code comments, docs, or PR descriptions. Keep such material in the private project repository.

## Commands

```bash
npm ci                  # Install dependencies
npm run build           # Typecheck and bundle
npm test                # Run tests
```

## CI

- `ci.yml`: build and tests on push and pull requests to `main`.
- `release.yml`: tag-triggered release.
