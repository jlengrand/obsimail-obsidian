import { describe, it, expect, vi, beforeEach } from "vitest";

const noticeSpy = vi.hoisted(() => vi.fn());
vi.mock("obsidian", () => ({
	Notice: noticeSpy,
	Plugin: class {},
}));

vi.mock("../api-client", () => ({
	getPendingNotes: vi.fn(),
	acknowledgeNotes: vi.fn(),
}));

vi.mock("../note-writer", () => ({
	writeNote: vi.fn(),
}));

vi.mock("../settings-tab", () => ({
	ObsimailSettingTab: class {},
}));

import { getPendingNotes, acknowledgeNotes } from "../api-client";
import { writeNote } from "../note-writer";
import ObsimailPlugin from "../main";

function makePlugin(): ObsimailPlugin {
	const plugin = Object.create(ObsimailPlugin.prototype) as ObsimailPlugin;
	plugin.settings = {
		apiUrl: "https://obsimail.com",
		apiToken: "token",
		pollingIntervalMinutes: 5,
		targetFolder: "Obsimail",
	};
	plugin.app = { vault: {} } as never;
	plugin.addSettingTab = vi.fn();
	plugin.addRibbonIcon = vi.fn();
	plugin.registerInterval = vi.fn();
	plugin.loadData = vi.fn().mockResolvedValue({});
	plugin.saveData = vi.fn();
	return plugin;
}

describe("ObsimailPlugin.syncNotes", () => {
	let plugin: ObsimailPlugin;

	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockImplementation(() => ({}));
		(acknowledgeNotes as ReturnType<typeof vi.fn>).mockResolvedValue(undefined);
		plugin = makePlugin();
	});

	it("shows no notice when there are 0 pending notes", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([]);

		await plugin.syncNotes();

		expect(noticeSpy).not.toHaveBeenCalled();
		expect(acknowledgeNotes).not.toHaveBeenCalled();
	});

	it("shows 'synced N new notes' notice after writing notes", async () => {
		const notes = [
			{ id: "1", subject: "First", body: "body1", receivedAt: "2026-04-23T10:00:00Z" },
			{ id: "2", subject: "Second", body: "body2", receivedAt: "2026-04-23T11:00:00Z" },
		];
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue(notes);
		(writeNote as ReturnType<typeof vi.fn>).mockResolvedValue("Obsimail/First.md");

		await plugin.syncNotes();

		expect(noticeSpy).toHaveBeenCalledWith("Obsimail: synced 2 new notes");
		expect(acknowledgeNotes).toHaveBeenCalledWith("https://obsimail.com", "token", ["1", "2"]);
	});

	it("uses singular 'note' when exactly 1 note synced", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([
			{ id: "1", subject: "Solo", body: "body", receivedAt: "2026-04-23T10:00:00Z" },
		]);
		(writeNote as ReturnType<typeof vi.fn>).mockResolvedValue("Obsimail/Solo.md");

		await plugin.syncNotes();

		expect(noticeSpy).toHaveBeenCalledWith("Obsimail: synced 1 new note");
	});

	it("skips failed notes and does not acknowledge them", async () => {
		const notes = [
			{ id: "1", subject: "Good", body: "body1", receivedAt: "2026-04-23T10:00:00Z" },
			{ id: "2", subject: "Bad", body: "body2", receivedAt: "2026-04-23T11:00:00Z" },
		];
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue(notes);
		(writeNote as ReturnType<typeof vi.fn>)
			.mockResolvedValueOnce("Obsimail/Good.md")
			.mockRejectedValueOnce(new Error("Disk full"));

		await plugin.syncNotes();

		expect(acknowledgeNotes).toHaveBeenCalledWith("https://obsimail.com", "token", ["1"]);
		expect(noticeSpy).toHaveBeenCalledWith("Obsimail: synced 1 new note");
	});

	it("shows no notice when all notes fail to write", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([
			{ id: "1", subject: "Bad", body: "body", receivedAt: "2026-04-23T10:00:00Z" },
		]);
		(writeNote as ReturnType<typeof vi.fn>).mockRejectedValue(new Error("Disk full"));

		await plugin.syncNotes();

		expect(acknowledgeNotes).not.toHaveBeenCalled();
		expect(noticeSpy).not.toHaveBeenCalled();
	});
});
