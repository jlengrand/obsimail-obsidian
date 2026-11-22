import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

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
import { DEFAULT_SETTINGS } from "../settings";

function makePlugin(): ObsimailPlugin {
	const plugin = Object.create(ObsimailPlugin.prototype) as ObsimailPlugin;
	plugin.settings = {
		apiUrl: "https://obsimail.com",
		apiToken: "token",
		pollingIntervalMinutes: 5,
		targetFolder: "Obsimail",
		unackedIds: [],
	};
	plugin.app = { vault: {} } as never;
	plugin.addSettingTab = vi.fn();
	plugin.addRibbonIcon = vi.fn();
	plugin.registerInterval = vi.fn();
	plugin.loadData = vi.fn().mockResolvedValue({});
	plugin.saveData = vi.fn();
	(plugin as unknown as { pollingIntervalId: null }).pollingIntervalId = null;
	return plugin;
}

describe("ObsimailPlugin lifecycle", () => {
	let plugin: ObsimailPlugin;
	let mockSetInterval: ReturnType<typeof vi.fn>;
	let mockClearInterval: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockReturnValue({});
		mockSetInterval = vi.fn().mockReturnValue(42);
		mockClearInterval = vi.fn();
		vi.stubGlobal("window", { setInterval: mockSetInterval, clearInterval: mockClearInterval });
		plugin = makePlugin();
	});

	afterEach(() => {
		vi.unstubAllGlobals();
	});

	it("onload loads settings, registers setting tab, ribbon icon and starts polling", async () => {
		await plugin.onload();
		expect(plugin.loadData).toHaveBeenCalled();
		expect(plugin.addSettingTab).toHaveBeenCalled();
		expect(plugin.addRibbonIcon).toHaveBeenCalledWith("mail", "Sync Obsimail now", expect.any(Function));
		expect(mockSetInterval).toHaveBeenCalled();
		expect(plugin.registerInterval).toHaveBeenCalledWith(42);
	});

	it("ribbon button runs a sync and shows a syncing notice", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([]);
		(plugin.loadData as ReturnType<typeof vi.fn>).mockResolvedValue({ apiToken: "token" });
		await plugin.onload();
		const ribbonCallback = (plugin.addRibbonIcon as ReturnType<typeof vi.fn>).mock.calls[0][2] as () => Promise<void>;

		await ribbonCallback();

		expect(noticeSpy).toHaveBeenCalledWith("Obsimail: syncing…");
		expect(getPendingNotes).toHaveBeenCalledWith("https://obsimail.com", "token");
	});

	it("onunload does not throw", () => {
		expect(() => plugin.onunload()).not.toThrow();
	});

	it("startPolling registers a setInterval with correct duration", () => {
		plugin.startPolling();
		const expectedMs = plugin.settings.pollingIntervalMinutes * 60 * 1000;
		expect(mockSetInterval).toHaveBeenCalledWith(expect.any(Function), expectedMs);
		expect(plugin.registerInterval).toHaveBeenCalledWith(42);
	});

	it("restartPolling clears old interval and starts a new one", () => {
		(plugin as unknown as { pollingIntervalId: number }).pollingIntervalId = 99;
		plugin.restartPolling();
		expect(mockClearInterval).toHaveBeenCalledWith(99);
		expect(mockSetInterval).toHaveBeenCalled();
	});

	it("restartPolling skips clearInterval when no existing interval", () => {
		plugin.restartPolling();
		expect(mockClearInterval).not.toHaveBeenCalled();
		expect(mockSetInterval).toHaveBeenCalled();
	});

	it("loadSettings merges stored data with defaults", async () => {
		(plugin.loadData as ReturnType<typeof vi.fn>).mockResolvedValue({ apiToken: "stored-token" });
		await plugin.loadSettings();
		expect(plugin.settings.apiToken).toBe("stored-token");
		expect(plugin.settings.apiUrl).toBe(DEFAULT_SETTINGS.apiUrl);
	});

	it("saveSettings persists settings via saveData", async () => {
		await plugin.saveSettings();
		expect(plugin.saveData).toHaveBeenCalledWith(plugin.settings);
	});
});

describe("ObsimailPlugin.syncNotes", () => {
	let plugin: ObsimailPlugin;

	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockReturnValue({});
		(acknowledgeNotes as ReturnType<typeof vi.fn>).mockResolvedValue(true);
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

	it("does not start a second sync while one is in flight", async () => {
		let release!: (notes: never[]) => void;
		(getPendingNotes as ReturnType<typeof vi.fn>).mockReturnValue(
			new Promise((resolve) => {
				release = resolve;
			})
		);

		const first = plugin.syncNotes();
		const second = plugin.syncNotes();
		release([]);
		await Promise.all([first, second]);

		expect(getPendingNotes).toHaveBeenCalledTimes(1);
	});

	it("releases the in-flight guard even when a sync throws", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("boom"));
		await expect(plugin.syncNotes()).rejects.toThrow("boom");

		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([]);
		await plugin.syncNotes();
		expect(getPendingNotes).toHaveBeenCalledTimes(2);
	});

	it("retries acknowledging notes written earlier without writing them again", async () => {
		plugin.settings.unackedIds = ["1"];
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([
			{ id: "1", subject: "Kept", body: "body", receivedAt: "2026-04-23T10:00:00Z" },
		]);

		await plugin.syncNotes();

		expect(writeNote).not.toHaveBeenCalled();
		expect(acknowledgeNotes).toHaveBeenCalledWith("https://obsimail.com", "token", ["1"]);
		expect(plugin.settings.unackedIds).toEqual([]);
	});

	it("writes a note once when acknowledgement fails and then succeeds on the next sync", async () => {
		const note = { id: "1", subject: "Once", body: "body", receivedAt: "2026-04-23T10:00:00Z" };
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([note]);
		(writeNote as ReturnType<typeof vi.fn>).mockResolvedValue("Obsimail/Once.md");
		(acknowledgeNotes as ReturnType<typeof vi.fn>).mockResolvedValueOnce(false).mockResolvedValueOnce(true);

		await plugin.syncNotes();
		expect(plugin.settings.unackedIds).toEqual(["1"]);
		expect(plugin.saveData).toHaveBeenCalledWith(expect.objectContaining({ unackedIds: ["1"] }));

		await plugin.syncNotes();

		expect(writeNote).toHaveBeenCalledTimes(1);
		expect(acknowledgeNotes).toHaveBeenLastCalledWith("https://obsimail.com", "token", ["1"]);
		expect(plugin.settings.unackedIds).toEqual([]);
	});

	it("persists written ids before calling acknowledge", async () => {
		(getPendingNotes as ReturnType<typeof vi.fn>).mockResolvedValue([
			{ id: "1", subject: "Order", body: "body", receivedAt: "2026-04-23T10:00:00Z" },
		]);
		(writeNote as ReturnType<typeof vi.fn>).mockResolvedValue("Obsimail/Order.md");

		await plugin.syncNotes();

		const saveOrder = (plugin.saveData as ReturnType<typeof vi.fn>).mock.invocationCallOrder[0];
		const ackOrder = (acknowledgeNotes as ReturnType<typeof vi.fn>).mock.invocationCallOrder[0];
		expect(saveOrder).toBeLessThan(ackOrder);
	});
});
