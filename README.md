# Obsimail Obsidian Plugin

Sync emails from your Obsimail account into your Obsidian vault as Markdown notes.

## Installation

1. Download `main.js` and `manifest.json` from the latest release.
2. Create the folder `.obsidian/plugins/obsimail/` inside your vault.
3. Copy both files into that folder.
4. Open Obsidian → Settings → Community plugins → enable **Obsimail**.

## Configuration

After enabling the plugin, go to Settings → Obsimail:

- **API URL** — leave as `https://obsimail.com` unless you self-host
- **API Token** — find your token in the Obsimail dashboard under Account → API Tokens
- **Polling interval** — how often to check for new emails (1, 5, 10, or 30 minutes)
- **Target folder** — vault folder where notes are written (default: `Obsimail`)

Use **Test Connection** to verify your token before saving.

## Usage

The plugin polls automatically at the configured interval. You can also click the envelope icon in the left ribbon to sync immediately.

Each email becomes a Markdown note in your target folder named after the subject line, with the date and body as content.
