import { describe, it, expect } from "vitest";
import { DEFAULT_SETTINGS } from "../settings";

describe("DEFAULT_SETTINGS", () => {
	it("has the expected default apiUrl", () => {
		expect(DEFAULT_SETTINGS.apiUrl).toBe("https://obsimail.com");
	});

	it("has an empty default apiToken", () => {
		expect(DEFAULT_SETTINGS.apiToken).toBe("");
	});

	it("has a default pollingIntervalMinutes of 5", () => {
		expect(DEFAULT_SETTINGS.pollingIntervalMinutes).toBe(5);
	});

	it("has a default targetFolder of 'Obsimail'", () => {
		expect(DEFAULT_SETTINGS.targetFolder).toBe("Obsimail");
	});

	it("has an empty default unackedIds list", () => {
		expect(DEFAULT_SETTINGS.unackedIds).toEqual([]);
	});

	it("contains exactly the expected keys", () => {
		expect(Object.keys(DEFAULT_SETTINGS).sort()).toEqual(
			["apiToken", "apiUrl", "pollingIntervalMinutes", "targetFolder", "unackedIds"]
		);
	});
});
