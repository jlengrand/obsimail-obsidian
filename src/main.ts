import { Plugin } from "obsidian";
import { DEFAULT_SETTINGS, ObsimailSettings } from "./settings";
import { ObsimailSettingTab } from "./settings-tab";

export default class ObsimailPlugin extends Plugin {
	settings: ObsimailSettings;

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new ObsimailSettingTab(this.app, this));
	}

	onunload() {}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}

	restartPolling() {
		// implemented in full plugin phase
	}
}
