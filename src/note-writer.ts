import { normalizePath, Vault } from "obsidian";

const MAX_NAME_ATTEMPTS = 20;

function sanitizeFilename(subject: string): string {
	const cleaned = subject
		.replace(/\s+/g, " ")
		.replace(/[/\\:*?"<>|]/g, "")
		.replace(/^\.+/, "") // no hidden files, and "." / ".." become empty
		.trim()
		.slice(0, 100)
		.trim();
	return cleaned || "Untitled";
}

function formatDate(isoString: string): string {
	return isoString.slice(0, 10); // YYYY-MM-DD
}

// Plain name first, then date-suffixed, then numbered. Bounded so a bad case cannot loop forever.
function candidateNames(base: string, dateStr: string): string[] {
	const names = [`${base}.md`, `${base} (${dateStr}).md`];
	for (let n = 2; names.length < MAX_NAME_ATTEMPTS; n++) {
		names.push(`${base} (${dateStr}) (${n}).md`);
	}
	return names;
}

export async function writeNote(
	vault: Vault,
	folder: string,
	subject: string,
	body: string,
	receivedAt: string
): Promise<string> {
	const dir = normalizePath(folder);
	if (!vault.getFolderByPath(dir)) {
		await vault.createFolder(dir);
	}

	const base = sanitizeFilename(subject);
	const dateStr = formatDate(receivedAt);
	const content = `# ${subject.replace(/\s+/g, " ").trim()}\n${dateStr}\n\n${body}`;

	for (const name of candidateNames(base, dateStr)) {
		const fullPath = normalizePath(`${dir}/${name}`);
		if (vault.getAbstractFileByPath(fullPath)) continue;
		try {
			await vault.create(fullPath, content);
			return fullPath;
		} catch (err) {
			// Created by someone else between the check and the write: try the next name.
			if (vault.getAbstractFileByPath(fullPath)) continue;
			throw err;
		}
	}
	throw new Error(`Obsimail: no free filename for "${subject}"`);
}
