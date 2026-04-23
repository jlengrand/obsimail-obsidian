import { describe, it, expect, vi, beforeEach } from "vitest";
import { writeNote } from "../note-writer";
import type { Vault } from "obsidian";

vi.mock("obsidian", () => ({}));

function makeVault(existingPaths: string[] = []): Vault {
	const created: Record<string, string> = {};
	const createdFolders: string[] = [];

	return {
		adapter: {
			exists: vi.fn(async (path: string) => existingPaths.includes(path) || path in created),
		},
		createFolder: vi.fn(async (path: string) => {
			createdFolders.push(path);
		}),
		create: vi.fn(async (path: string, content: string) => {
			created[path] = content;
		}),
		_created: created,
		_createdFolders: createdFolders,
	} as unknown as Vault;
}

describe("writeNote", () => {
	it("creates folder and file with correct content", async () => {
		const vault = makeVault();

		const path = await writeNote(vault, "Obsimail", "Hello World", "Email body", "2026-04-23T10:00:00Z");

		expect(vault.createFolder).toHaveBeenCalledWith("Obsimail");
		expect(vault.create).toHaveBeenCalledWith(
			"Obsimail/Hello World.md",
			"# Hello World\n2026-04-23\n\nEmail body"
		);
		expect(path).toBe("Obsimail/Hello World.md");
	});

	it("does not create folder if it already exists", async () => {
		const vault = makeVault(["Obsimail"]);

		await writeNote(vault, "Obsimail", "Test", "body", "2026-04-23T10:00:00Z");

		expect(vault.createFolder).not.toHaveBeenCalled();
	});

	it("appends date suffix when filename already exists", async () => {
		const vault = makeVault(["Obsimail", "Obsimail/Duplicate.md"]);

		const path = await writeNote(vault, "Obsimail", "Duplicate", "body", "2026-04-23T10:00:00Z");

		expect(path).toBe("Obsimail/Duplicate (2026-04-23).md");
	});

	it("sanitizes invalid filename characters", async () => {
		const vault = makeVault();

		const path = await writeNote(vault, "Obsimail", 'Bad/Name:With*Chars?"<>|', "body", "2026-04-23T00:00:00Z");

		expect(path).toBe("Obsimail/BadNameWithChars.md");
	});

	it("truncates subject to 100 characters for filename", async () => {
		const vault = makeVault();
		const longSubject = "A".repeat(110);

		const path = await writeNote(vault, "Obsimail", longSubject, "body", "2026-04-23T00:00:00Z");

		expect(path).toBe(`Obsimail/${"A".repeat(100)}.md`);
	});

	it("uses Untitled when subject sanitizes to empty string", async () => {
		const vault = makeVault();

		const path = await writeNote(vault, "Obsimail", "///", "body", "2026-04-23T00:00:00Z");

		expect(path).toBe("Obsimail/Untitled.md");
	});
});
