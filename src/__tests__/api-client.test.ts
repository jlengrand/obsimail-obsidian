import { describe, it, expect, vi, beforeEach } from "vitest";

const noticeSpy = vi.hoisted(() => vi.fn());
vi.mock("obsidian", () => ({
	Notice: noticeSpy,
}));

import { getPendingNotes, acknowledgeNotes } from "../api-client";

describe("getPendingNotes", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockImplementation(() => ({}));
	});

	it("returns notes on success", async () => {
		const mockNotes = [{ id: "1", subject: "Hello", body: "World", receivedAt: "2026-04-23T10:00:00Z" }];
		global.fetch = vi.fn().mockResolvedValue({
			ok: true,
			status: 200,
			json: () => Promise.resolve(mockNotes),
		} as Response);

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual(mockNotes);
		expect(noticeSpy).not.toHaveBeenCalled();
	});

	it("shows auth notice and returns [] on 401", async () => {
		global.fetch = vi.fn().mockResolvedValue({
			ok: false,
			status: 401,
		} as Response);

		const result = await getPendingNotes("https://obsimail.com", "bad-token");

		expect(result).toEqual([]);
		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: authentication failed — please check your API token in settings"
		);
	});

	it("shows network error notice and returns [] on fetch failure", async () => {
		global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual([]);
		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: could not reach obsimail.com — will retry on next interval"
		);
	});

	it("shows unexpected error notice and returns [] on non-401 error status", async () => {
		global.fetch = vi.fn().mockResolvedValue({
			ok: false,
			status: 500,
		} as Response);

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual([]);
		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: unexpected error (500) — will retry on next interval"
		);
	});
});

describe("acknowledgeNotes", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockImplementation(() => ({}));
	});

	it("calls acknowledge endpoint with correct payload", async () => {
		global.fetch = vi.fn().mockResolvedValue({
			ok: true,
			status: 200,
		} as Response);

		await acknowledgeNotes("https://obsimail.com", "token123", ["1", "2"]);

		expect(fetch).toHaveBeenCalledWith("https://obsimail.com/api/notes/acknowledge", {
			method: "POST",
			headers: {
				Authorization: "Bearer token123",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ ids: ["1", "2"] }),
		});
		expect(noticeSpy).not.toHaveBeenCalled();
	});

	it("shows auth notice on 401", async () => {
		global.fetch = vi.fn().mockResolvedValue({
			ok: false,
			status: 401,
		} as Response);

		await acknowledgeNotes("https://obsimail.com", "bad-token", ["1"]);

		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: authentication failed — please check your API token in settings"
		);
	});

	it("shows network error notice on fetch failure", async () => {
		global.fetch = vi.fn().mockRejectedValue(new Error("Network error"));

		await acknowledgeNotes("https://obsimail.com", "token123", ["1"]);

		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: could not reach obsimail.com — will retry on next interval"
		);
	});
});
