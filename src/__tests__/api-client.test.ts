import { describe, it, expect, vi, beforeEach } from "vitest";

const noticeSpy = vi.hoisted(() => vi.fn());
const requestUrlMock = vi.hoisted(() => vi.fn());

vi.mock("obsidian", () => ({
	Notice: noticeSpy,
	requestUrl: requestUrlMock,
}));

import { getPendingNotes, acknowledgeNotes } from "../api-client";

describe("getPendingNotes", () => {
	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockImplementation(() => ({}));
	});

	it("returns notes on success", async () => {
		const mockNotes = [{ id: "1", subject: "Hello", body: "World", receivedAt: "2026-04-23T10:00:00Z" }];
		requestUrlMock.mockResolvedValue({ status: 200, json: mockNotes });

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual(mockNotes);
		expect(noticeSpy).not.toHaveBeenCalled();
	});

	it("shows auth notice and returns [] on 401", async () => {
		requestUrlMock.mockResolvedValue({ status: 401 });

		const result = await getPendingNotes("https://obsimail.com", "bad-token");

		expect(result).toEqual([]);
		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: authentication failed — please check your API token in settings"
		);
	});

	it("drops malformed entries and keeps valid ones", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		const good = { id: "1", subject: "Hello", body: "World", receivedAt: "2026-04-23T10:00:00Z" };
		requestUrlMock.mockResolvedValue({
			status: 200,
			json: [good, { subject: "no id", body: "x", receivedAt: "2026-04-23T10:00:00Z" }, { ...good, id: "3", receivedAt: "not a date" }],
		});

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual([good]);
		expect(errorSpy).toHaveBeenCalledWith("Obsimail: dropped 2 malformed note(s) from server response");
		errorSpy.mockRestore();
	});

	it("returns [] when the response is not an array", async () => {
		const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
		requestUrlMock.mockResolvedValue({ status: 200, json: { notes: [] } });

		expect(await getPendingNotes("https://obsimail.com", "token123")).toEqual([]);
		expect(errorSpy).toHaveBeenCalled();
		errorSpy.mockRestore();
	});

	it("shows network error notice and returns [] on fetch failure", async () => {
		requestUrlMock.mockRejectedValue(new Error("Network error"));

		const result = await getPendingNotes("https://obsimail.com", "token123");

		expect(result).toEqual([]);
		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: could not reach https://obsimail.com — will retry on next interval"
		);
	});

	it("shows unexpected error notice and returns [] on non-401 error status", async () => {
		requestUrlMock.mockResolvedValue({ status: 500 });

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

	it("calls acknowledge endpoint with correct payload and returns true on success", async () => {
		requestUrlMock.mockResolvedValue({ status: 200 });

		expect(await acknowledgeNotes("https://obsimail.com", "token123", ["1", "2"])).toBe(true);

		expect(requestUrlMock).toHaveBeenCalledWith({
			url: "https://obsimail.com/api/notes/acknowledge",
			method: "POST",
			headers: {
				"X-API-Token": "token123",
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ ids: ["1", "2"] }),
			throw: false,
		});
		expect(noticeSpy).not.toHaveBeenCalled();
	});

	it("shows auth notice on 401", async () => {
		requestUrlMock.mockResolvedValue({ status: 401 });

		expect(await acknowledgeNotes("https://obsimail.com", "bad-token", ["1"])).toBe(false);

		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: authentication failed — please check your API token in settings"
		);
	});

	it("returns false on non-2xx status without a notice", async () => {
		requestUrlMock.mockResolvedValue({ status: 500 });

		expect(await acknowledgeNotes("https://obsimail.com", "token123", ["1"])).toBe(false);
		expect(noticeSpy).not.toHaveBeenCalled();
	});

	it("shows network error notice on fetch failure", async () => {
		requestUrlMock.mockRejectedValue(new Error("Network error"));

		expect(await acknowledgeNotes("https://obsimail.com", "token123", ["1"])).toBe(false);

		expect(noticeSpy).toHaveBeenCalledWith(
			"Obsimail: could not reach https://obsimail.com — will retry on next interval"
		);
	});
});
