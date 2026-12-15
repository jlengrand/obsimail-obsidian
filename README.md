# Email to Notes

Sync emails from your [Obsimail](https://obsimail.com) account into your [Obsidian](https://obsidian.md) vault as Markdown notes.

Email to Notes is the Obsidian client for the Obsimail email service. Not affiliated with Obsidian.

## Requirements

- An Obsimail account at https://obsimail.com
- An API token, from the Obsimail dashboard

## Pricing

The plugin is free to install. It works with the Obsimail service, which has a free tier and a paid tier.

See https://obsimail.com/pricing for current pricing.

## Installation

### From Obsidian (recommended)

1. Open **Settings → Community plugins**. Turn off Restricted mode if it is on.
2. Select **Browse**, search for **Email to Notes**, then select **Install**.
3. Select **Enable**.

### Manual install

1. Download `main.js` and `manifest.json` from the [latest release](../../releases/latest).
2. Create the folder `.obsidian/plugins/email-to-notes/` inside your vault.
3. Copy both files into that folder.
4. Open **Settings → Community plugins** and enable **Email to Notes**.

## Configuration

Open **Settings → Email to Notes**:

- **API URL:** leave as `https://obsimail.com`.
- **API token:** copy it from the Obsimail [dashboard](https://obsimail.com/dashboard) under Account → API Tokens.
- **Polling interval:** how often to check for new emails (1, 5, 10 or 30 minutes).
- **Target folder:** the vault folder where notes are written. Default: `Obsimail`.
- **Test connection:** checks that your token works. Use it before you rely on sync.

## Usage

The plugin checks for new emails at the polling interval you choose. To sync straight away, select the envelope icon in the left ribbon.

Each email becomes one Markdown note in the target folder. The file is named after the subject line. If a file with that name already exists, the date is added to the name, and then a counter if needed. The note contains the subject as a heading, the received date, and the email body.

## Data and privacy

The plugin sends your API token to the API URL you configure, and downloads your pending emails from there. It does not send anything else.

Settings, including your API token, are stored in plain text in `.obsidian/plugins/email-to-notes/data.json` inside your vault. Anyone with access to that file can use the token, so treat it like a password.

For how the Obsimail service handles your data, see https://obsimail.com/privacy.

## Development

```bash
npm ci
npm run dev              # watch build with inline sourcemaps
npm run build            # type check and production build
npm run test:coverage    # tests with per-file 70% coverage thresholds
```

Releases: bump the version with `npm version <patch|minor|major> --no-git-tag-version`, commit, then push a tag that matches the new version exactly (for example `1.0.1`). The release workflow builds the plugin and attaches `main.js` and `manifest.json` to a GitHub release.

## License

MIT. See [LICENSE](LICENSE). The MIT license covers this plugin only. The Obsimail service is a separate product and is not licensed under MIT.

## Author

* [@jlengrand](https://github.com/jlengrand)