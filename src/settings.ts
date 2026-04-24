export interface ObsimailSettings {
	apiUrl: string;
	apiToken: string;
	pollingIntervalMinutes: number;
	targetFolder: string;
}

export const DEFAULT_SETTINGS: ObsimailSettings = {
	apiUrl: "https://api.obsimail.com",
	apiToken: "",
	pollingIntervalMinutes: 5,
	targetFolder: "Obsimail",
};
