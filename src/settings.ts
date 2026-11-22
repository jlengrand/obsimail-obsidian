export interface ObsimailSettings {
	apiUrl: string;
	apiToken: string;
	pollingIntervalMinutes: number;
	targetFolder: string;
	// IDs written to the vault but not yet acknowledged on the server. Never mutate DEFAULT_SETTINGS.unackedIds; reassign it.
	unackedIds: string[];
}

export const DEFAULT_SETTINGS: ObsimailSettings = {
	apiUrl: "https://obsimail.com",
	apiToken: "",
	pollingIntervalMinutes: 5,
	targetFolder: "Obsimail",
	unackedIds: [],
};
