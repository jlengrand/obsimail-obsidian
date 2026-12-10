# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Git workflow (mandatory)

**Never commit or push to `main`.** All work happens on a feature branch and lands via a pull request. If on `main`, create a branch first (`git switch -c <name>`), commit there, push, and open a PR with `gh pr create`. Never merge or push straight to `main`, even for small or doc-only changes.

## Obsidian developer policies (mandatory)

This is a community plugin, so it **must follow the Obsidian developer policies**: https://docs.obsidian.md/community-directory/developer-policies. Read them before adding features, network calls, settings, or telemetry, and re-check them when changing behaviour that touches the vault, network access, or user data. Non-compliance can get the plugin rejected or removed from the community directory.

## Obsidian naming guidelines (mandatory)

The plugin `name` in `manifest.json` must follow the naming rules at https://docs.obsidian.md/manifest#name:
- Short and descriptive; English, Basic Latin characters only.
- Punctuation limited to hyphens, plus signs and parentheses. No emoji or special characters.
- Must not include "Obsidian", variations such as "Obsi-" or "-sidian", the word "Plugin", or the names of Obsidian core plugins or features (e.g. "Live Preview", "Bases").
- No profanity or content the Code of Conduct prohibits.
- Must be unique in the community directory.

An invalid name gets the plugin delisted, so check any name change against these rules.

## What this project does

Obsidian plugin for [Obsimail](https://obsimail.com): a self-hosted email service that captures inbound emails. The plugin pulls those emails from the Obsimail backend API and writes them into the vault as Markdown notes.

```
Internet → Cloudflare Email Routing → Email Worker → Backend API → PostgreSQL
                                                          ↑
                                              this plugin (sync into the vault)
```

The backend, worker and web UI live in the separate `jlengrand/obsimail` repo.

## Commands

```bash
npm ci                  # Install dependencies
npm run build           # tsc --noEmit + esbuild bundle to main.js
npm run dev             # esbuild watch mode
npm test                # vitest run
npm run test:coverage   # vitest with coverage (lcov uploaded to Codecov in CI)
```

## Architecture

TypeScript, bundled by esbuild into `main.js`. Sources in `src/`:
- `main.ts` — plugin entry point, sync lifecycle
- `api-client.ts` — calls the Obsimail backend API, validates responses
- `note-writer.ts` — turns emails into Markdown notes in the vault
- `settings.ts` / `settings-tab.ts` — plugin settings and their UI

Tests live in `src/__tests__/`, with the Obsidian API mocked in `src/__mocks__/`.

## CI/CD

- `ci.yml` — On push/PR to `main`: `npm run build` (`tsc --noEmit` + esbuild) + vitest with coverage, uploads lcov to Codecov
- `release.yml` — Tag-triggered release

`tsc` only typechecks (`--noEmit`); esbuild does the bundling.
