import { Notice, Plugin } from "obsidian";
import { DEFAULT_SETTINGS, ObsimailSettings } from "./settings";
import { ObsimailSettingTab } from "./settings-tab";
import { acknowledgeNotes, getPendingNotes } from "./api-client";
import { writeNote } from "./note-writer";

export default class ObsimailPlugin extends Plugin {
	settings: ObsimailSettings;
	private pollingIntervalId: number | null = null;
	private syncing = false;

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
		// registerInterval() registrations are cleared by Obsidian on unload.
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

	// Polling and the ribbon button can both call this; only one run may be in flight.
	async syncNotes() {
		if (this.syncing) return;
		this.syncing = true;
		try {
			await this.runSync();
		} finally {
			this.syncing = false;
		}
	}

	private async runSync() {
		const { apiUrl, apiToken, targetFolder } = this.settings;
		const notes = await getPendingNotes(apiUrl, apiToken);

		// Written on an earlier run but never acknowledged: still pending on the server, so skip them here.
		const alreadyWritten = new Set(this.settings.unackedIds);
		const newlyWritten: string[] = [];
		for (const note of notes) {
			if (alreadyWritten.has(note.id)) continue;
			try {
				await writeNote(this.app.vault, targetFolder, note.subject, note.body, note.receivedAt);
				newlyWritten.push(note.id);
			} catch (err) {
				console.error(`Obsimail: failed to write note "${note.subject}"`, err);
			}
		}

		// Persist before acknowledging, so a failed ack is retried on the next run instead of re-written.
		if (newlyWritten.length > 0) {
			this.settings.unackedIds = [...this.settings.unackedIds, ...newlyWritten];
			await this.saveSettings();
		}
		if (this.settings.unackedIds.length === 0) return;

		const acknowledged = await acknowledgeNotes(apiUrl, apiToken, this.settings.unackedIds);
		if (!acknowledged) return;

		this.settings.unackedIds = [];
		await this.saveSettings();
		if (newlyWritten.length > 0) {
			new Notice(`Obsimail: synced ${newlyWritten.length} new note${newlyWritten.length === 1 ? "" : "s"}`);
		}
	}

	async loadSettings() {
		this.settings = Object.assign({}, DEFAULT_SETTINGS, await this.loadData());
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}
