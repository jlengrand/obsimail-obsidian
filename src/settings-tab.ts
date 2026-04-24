import { App, Notice, PluginSettingTab, Setting, requestUrl } from "obsidian";
import type ObsimailPlugin from "./main";

export class ObsimailSettingTab extends PluginSettingTab {
	plugin: ObsimailPlugin;

	constructor(app: App, plugin: ObsimailPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		new Setting(containerEl)
			.setName("API URL")
			.setDesc("Base URL of your Obsimail instance (change only if self-hosting)")
			.addText((text) =>
				text
					.setPlaceholder("https://api.obsimail.com")
					.setValue(this.plugin.settings.apiUrl)
					.onChange(async (value) => {
						this.plugin.settings.apiUrl = (value.trim() || "https://api.obsimail.com").replace(/\/+$/, "");
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("API Token")
			.setDesc("Find your API token in the Obsimail dashboard")
			.addText((text) => {
				text.inputEl.type = "password";
				text
					.setPlaceholder("Enter your API token")
					.setValue(this.plugin.settings.apiToken)
					.onChange(async (value) => {
						this.plugin.settings.apiToken = value.trim();
						await this.plugin.saveSettings();
					});
			});

		new Setting(containerEl)
			.setName("Polling interval")
			.setDesc("How often to check for new emails")
			.addDropdown((dropdown) =>
				dropdown
					.addOption("1", "Every 1 minute")
					.addOption("5", "Every 5 minutes")
					.addOption("10", "Every 10 minutes")
					.addOption("30", "Every 30 minutes")
					.setValue(String(this.plugin.settings.pollingIntervalMinutes))
					.onChange(async (value) => {
						this.plugin.settings.pollingIntervalMinutes = parseInt(value, 10);
						await this.plugin.saveSettings();
						this.plugin.restartPolling();
					})
			);

		new Setting(containerEl)
			.setName("Target folder")
			.setDesc("Vault folder where synced emails will be saved")
			.addText((text) =>
				text
					.setPlaceholder("Obsimail")
					.setValue(this.plugin.settings.targetFolder)
					.onChange(async (value) => {
						this.plugin.settings.targetFolder = value.trim() || "Obsimail";
						await this.plugin.saveSettings();
					})
			);

		new Setting(containerEl)
			.setName("Test connection")
			.setDesc("Verify your API token is valid")
			.addButton((btn) =>
				btn
					.setButtonText("Test Connection")
					.setCta()
					.onClick(async () => {
						btn.setButtonText("Testing…");
						btn.setDisabled(true);
						try {
							const res = await requestUrl({
								url: `${this.plugin.settings.apiUrl}/api/me`,
								headers: {
									"X-API-Token": this.plugin.settings.apiToken,
								},
								throw: false,
							});
							if (res.status === 200) {
								new Notice("Obsimail: connection successful");
							} else if (res.status === 401) {
								new Notice("Obsimail: authentication failed — please check your API token");
							} else {
								new Notice(`Obsimail: unexpected response (${res.status})`);
							}
						} catch {
							new Notice(`Obsimail: could not reach ${this.plugin.settings.apiUrl} — check API URL in settings`);
						} finally {
							btn.setButtonText("Test Connection");
							btn.setDisabled(false);
						}
					})
			);
	}
}
