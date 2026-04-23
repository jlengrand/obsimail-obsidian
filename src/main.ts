import { Notice, Plugin } from "obsidian";
import { DEFAULT_SETTINGS, ObsimailSettings } from "./settings";
import { ObsimailSettingTab } from "./settings-tab";
import { acknowledgeNotes, getPendingNotes } from "./api-client";
import { writeNote } from "./note-writer";

export default class ObsimailPlugin extends Plugin {
	settings: ObsimailSettings;
	private pollingIntervalId: number | null = null;

	async onload() {
		await this.loadSettings();
		this.addSettingTab(new ObsimailSettingTab(this.app, this));
		this.addRibbonIcon("mail", "Sync Obsimail now", async () => {
			new Notice("Obsimail: syncing…");
			await this.syncNotes();
		});
		this.startPolling();
	}

	onunload() {
		// Obsidian cleans up intervals registered via registerInterval
	}

	startPolling() {
		const intervalMs = this.settings.pollingIntervalMinutes * 60 * 1000;
		this.pollingIntervalId = this.registerInterval(
			window.setInterval(() => this.syncNotes(), intervalMs)
		);
	}

	restartPolling() {
		if (this.pollingIntervalId !== null) {
			window.clearInterval(this.pollingIntervalId);
			this.pollingIntervalId = null;
		}
		this.startPolling();
	}

	async syncNotes() {
		const { apiUrl, apiToken, targetFolder } = this.settings;
		const notes = await getPendingNotes(apiUrl, apiToken);
		if (notes.length === 0) return;

		const acknowledgedIds: string[] = [];
		for (const note of notes) {
			try {
				await writeNote(this.app.vault, targetFolder, note.subject, note.body, note.receivedAt);
				acknowledgedIds.push(note.id);
			} catch (err) {
				console.error(`Obsimail: failed to write note "${note.subject}"`, err);
			}
		}

		if (acknowledgedIds.length > 0) {
			await acknowledgeNotes(apiUrl, apiToken, acknowledgedIds);
			new Notice(`Obsimail: synced ${acknowledgedIds.length} new note${acknowledgedIds.length === 1 ? "" : "s"}`);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
