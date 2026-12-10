import { Notice, requestUrl } from "obsidian";

export interface PendingNote {
	id: string;
	subject: string;
	body: string;
	receivedAt: string;
}

function isPendingNote(value: unknown): value is PendingNote {
	if (typeof value !== "object" || value === null) return false;
	const v = value as Record<string, unknown>;
	return (
		typeof v.id === "string" &&
		typeof v.subject === "string" &&
		typeof v.body === "string" &&
		typeof v.receivedAt === "string" &&
		!Number.isNaN(Date.parse(v.receivedAt))
	);
}

function validateNotes(json: unknown): PendingNote[] {
	if (!Array.isArray(json)) {
		console.error("Obsimail: unexpected response from pending notes endpoint");
		return [];
	}
	const valid = json.filter(isPendingNote);
	const dropped = json.length - valid.length;
	if (dropped > 0) {
		console.error(`Obsimail: dropped ${dropped} malformed note(s) from server response`);
	}
	return valid;
}

export async function getPendingNotes(baseUrl: string, token: string): Promise<PendingNote[]> {
	let res;
	try {
		res = await requestUrl({
			url: `${baseUrl}/api/notes/pending`,
			headers: { "X-API-Token": token },
			throw: false,
		});
	} catch {
		new Notice(`Obsimail: could not reach ${baseUrl} — will retry on next interval`);
		return [];
	}

	if (res.status === 401) {
		new Notice("Obsimail: authentication failed — please check your API token in settings");
		return [];
	}

	if (res.status < 200 || res.status >= 300) {
		new Notice(`Obsimail: unexpected error (${res.status}) — will retry on next interval`);
		return [];
	}

	return validateNotes(res.json);
}

/** Returns true only when the server confirmed the acknowledgement. */
export async function acknowledgeNotes(baseUrl: string, token: string, ids: string[]): Promise<boolean> {
	let res;
	try {
		res = await requestUrl({
			url: `${baseUrl}/api/notes/acknowledge`,
			method: "POST",
			headers: {
				"X-API-Token": token,
				"Content-Type": "application/json",
			},
			body: JSON.stringify({ ids }),
			throw: false,
		});
	} catch {
		new Notice(`Obsimail: could not reach ${baseUrl} — will retry on next interval`);
		return false;
	}

	if (res.status === 401) {
		new Notice("Obsimail: authentication failed — please check your API token in settings");
		return false;
	}

	return res.status >= 200 && res.status < 300;
}
