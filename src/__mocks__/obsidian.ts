export class Notice {
	constructor(public message: string) {}
}

export class Plugin {}
export class PluginSettingTab {}

export class Setting {
	setName() { return this; }
	setDesc() { return this; }
	addText() { return this; }
	addDropdown() { return this; }
	addButton() { return this; }
}

export class App {}

export const normalizePath = (path: string): string => path;
