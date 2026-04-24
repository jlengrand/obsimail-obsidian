import { describe, it, expect } from "vitest";

const DEFAULT_URL = "https://api.obsimail.com";

function normalizeApiUrl(value: string): string {
	return (value.trim() || DEFAULT_URL).replace(/\/+$/, "");
}

describe("normalizeApiUrl", () => {
	it("strips single trailing slash", () => {
		expect(normalizeApiUrl("https://api.obsimail.com/")).toBe("https://api.obsimail.com");
	});

	it("strips multiple trailing slashes", () => {
		expect(normalizeApiUrl("https://api.obsimail.com///")).toBe("https://api.obsimail.com");
	});

	it("leaves URL without trailing slash unchanged", () => {
		expect(normalizeApiUrl("https://api.obsimail.com")).toBe("https://api.obsimail.com");
	});

	it("falls back to default when value is empty", () => {
		expect(normalizeApiUrl("")).toBe(DEFAULT_URL);
	});

	it("falls back to default when value is whitespace only", () => {
		expect(normalizeApiUrl("   ")).toBe(DEFAULT_URL);
	});

	it("preserves path segments while stripping trailing slash", () => {
		expect(normalizeApiUrl("https://api.obsimail.com/v2/")).toBe("https://api.obsimail.com/v2");
	});

	it("trims surrounding whitespace before normalizing", () => {
		expect(normalizeApiUrl("  https://api.obsimail.com/  ")).toBe("https://api.obsimail.com");
	});
});
