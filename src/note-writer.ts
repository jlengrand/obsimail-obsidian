import { Vault } from "obsidian";

function sanitizeFilename(subject: string): string {
	return subject
		.replace(/[/\\:*?"<>|]/g, "")
		.trim()
		.slice(0, 100) || "Untitled";
}

function formatDate(isoString: string): string {
	return isoString.slice(0, 10); // YYYY-MM-DD
}

export async function writeNote(
	vault: Vault,
	folder: string,
	subject: string,
	body: string,
	receivedAt: string
): Promise<string> {
	if (!(await vault.adapter.exists(folder))) {
		await vault.createFolder(folder);
	}

	const base = sanitizeFilename(subject);
	const dateStr = formatDate(receivedAt);
	let filename = `${base}.md`;
	let fullPath = `${folder}/${filename}`;

	if (await vault.adapter.exists(fullPath)) {
		filename = `${base} (${dateStr}).md`;
		fullPath = `${folder}/${filename}`;
	}

	const content = `# ${subject}\n${dateStr}\n\n${body}`;
	await vault.create(fullPath, content);
	return fullPath;
}
