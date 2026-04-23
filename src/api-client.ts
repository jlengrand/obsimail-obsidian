import { Notice } from "obsidian";

export interface PendingNote {
	id: string;
	subject: string;
	body: string;
	receivedAt: string;
}

export async function getPendingNotes(baseUrl: string, token: string): Promise<PendingNote[]> {
	let res: Response;
	try {
		res = await fetch(`${baseUrl}/api/notes/pending`, {
			headers: { Authorization: `Bearer ${token}` },
		});
	} catch {
		new Notice("Obsimail: could not reach obsimail.com — will retry on next interval");
		return [];
	}

	if (res.status === 401) {
		new Notice("Obsimail: authentication failed — please check your API token in settings");
		return [];
	}

	if (!res.ok) {
		new Notice(`Obsimail: unexpected error (${res.status}) — will retry on next interval`);
		return [];
	}

	return res.json() as Promise<PendingNote[]>;
}

export async function acknowledgeNotes(baseUrl: string, token: string, ids: string[]): Promise<void> {
	let res: Response;
	try {
		res = await fetch(`${baseUrl}/api/notes/acknowledge`, {
			method: "POST",
			headers: {
				Authorization: `Bearer ${token}`,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ ids }),
		});
	} catch {
		new Notice("Obsimail: could not reach obsimail.com — will retry on next interval");
		return;
	}

	if (res.status === 401) {
		new Notice("Obsimail: authentication failed — please check your API token in settings");
	}
}
