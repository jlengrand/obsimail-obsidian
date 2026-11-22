import { describe, it, expect, vi } from "vitest";
import { writeNote } from "../note-writer";
import type { Vault } from "obsidian";

vi.mock("obsidian", () => ({ normalizePath: (p: string) => p }));

function makeVault(existingPaths: string[] = []): Vault {
	const created: Record<string, string> = {};
	const createdFolders: string[] = [];
	const exists = (path: string) => existingPaths.includes(path) || path in created;

	return {
		getFolderByPath: vi.fn((path: string) => (existingPaths.includes(path) ? { path } : null)),
		getAbstractFileByPath: vi.fn((path: string) => (exists(path) ? { path } : null)),
		createFolder: vi.fn(async (path: string) => {
			createdFolders.push(path);
		}),
		create: vi.fn(async (path: string, content: string) => {
			if (exists(path)) throw new Error("File already exists.");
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

	it("writes three distinct files for three notes with the same subject and date", async () => {
		const vault = makeVault();
		const date = "2026-04-23T10:00:00Z";

		const paths = [
			await writeNote(vault, "Obsimail", "Same", "one", date),
			await writeNote(vault, "Obsimail", "Same", "two", date),
			await writeNote(vault, "Obsimail", "Same", "three", date),
		];

		expect(paths).toEqual([
			"Obsimail/Same.md",
			"Obsimail/Same (2026-04-23).md",
			"Obsimail/Same (2026-04-23) (2).md",
		]);
	});

	it("moves on to the next name when create loses a race", async () => {
		const vault = makeVault();
		// Another writer creates the plain name between the existence check and the write.
		(vault.create as unknown as ReturnType<typeof vi.fn>).mockImplementationOnce(async (path: string) => {
			(vault.getAbstractFileByPath as ReturnType<typeof vi.fn>).mockImplementation((p: string) =>
				p === path ? { path } : null
			);
			throw new Error("File already exists.");
		});

		const path = await writeNote(vault, "Obsimail", "Race", "body", "2026-04-23T10:00:00Z");

		expect(path).toBe("Obsimail/Race (2026-04-23).md");
	});

	it("rethrows create errors that are not collisions", async () => {
		const vault = makeVault();
		(vault.create as unknown as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error("Disk full"));

		await expect(writeNote(vault, "Obsimail", "X", "body", "2026-04-23T10:00:00Z")).rejects.toThrow("Disk full");
	});

	it("throws once all candidate names are taken", async () => {
		const date = "2026-04-23";
		const taken = ["Obsimail/Full.md", `Obsimail/Full (${date}).md`];
		for (let n = 2; n <= 20; n++) taken.push(`Obsimail/Full (${date}) (${n}).md`);
		const vault = makeVault(taken);

		await expect(writeNote(vault, "Obsimail", "Full", "body", `${date}T10:00:00Z`)).rejects.toThrow(
			'no free filename for "Full"'
		);
	});

	it("collapses newlines and whitespace in filename and heading", async () => {
		const vault = makeVault();

		const path = await writeNote(vault, "Obsimail", "a\n  b", "body", "2026-04-23T10:00:00Z");

		expect(path).toBe("Obsimail/a b.md");
		expect(vault.create).toHaveBeenCalledWith("Obsimail/a b.md", "# a b\n2026-04-23\n\nbody");
	});

	it.each([
		["...", "Obsimail/Untitled.md"],
		["..", "Obsimail/Untitled.md"],
		["../x", "Obsimail/x.md"],
		["   ", "Obsimail/Untitled.md"],
	])("sanitizes subject %j to %s", async (subject, expected) => {
		const vault = makeVault();

		expect(await writeNote(vault, "Obsimail", subject, "body", "2026-04-23T10:00:00Z")).toBe(expected);
	});
});
