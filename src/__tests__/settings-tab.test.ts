import { describe, it, expect, vi, beforeEach } from "vitest";

type TextComponent = {
	inputEl: { type: string };
	setPlaceholder: () => TextComponent;
	setValue: () => TextComponent;
	onChange: (fn: (v: string) => Promise<void>) => TextComponent;
	_cb: (v: string) => Promise<void>;
};

type DropdownComponent = {
	addOption: () => DropdownComponent;
	setValue: () => DropdownComponent;
	onChange: (fn: (v: string) => Promise<void>) => DropdownComponent;
	_cb: (v: string) => Promise<void>;
};

type ButtonComponent = {
	setButtonText: () => ButtonComponent;
	setCta: () => ButtonComponent;
	setDisabled: () => ButtonComponent;
	onClick: (fn: () => Promise<void>) => ButtonComponent;
	_cb: () => Promise<void>;
};

const noticeSpy = vi.hoisted(() => vi.fn());
const requestUrlMock = vi.hoisted(() => vi.fn());
const capturedTexts = vi.hoisted(() => [] as TextComponent[]);
const capturedDropdowns = vi.hoisted(() => [] as DropdownComponent[]);
const capturedButtons = vi.hoisted(() => [] as ButtonComponent[]);

vi.mock("obsidian", () => {
	function makeText(): TextComponent {
		const t = {
			inputEl: { type: "" },
			setPlaceholder() { return t; },
			setValue() { return t; },
			onChange(fn: (v: string) => Promise<void>) { t._cb = fn; return t; },
			_cb: async (_v: string) => {},
		};
		return t;
	}

	function makeDropdown(): DropdownComponent {
		const d = {
			addOption() { return d; },
			setValue() { return d; },
			onChange(fn: (v: string) => Promise<void>) { d._cb = fn; return d; },
			_cb: async (_v: string) => {},
		};
		return d;
	}

	function makeButton(): ButtonComponent {
		const b = {
			setButtonText() { return b; },
			setCta() { return b; },
			setDisabled() { return b; },
			onClick(fn: () => Promise<void>) { b._cb = fn; return b; },
			_cb: async () => {},
		};
		return b;
	}

	class MockSetting {
		setName() { return this; }
		setDesc() { return this; }
		addText(cb: (t: TextComponent) => void) {
			const t = makeText();
			capturedTexts.push(t);
			cb(t);
			return this;
		}
		addDropdown(cb: (d: DropdownComponent) => void) {
			const d = makeDropdown();
			capturedDropdowns.push(d);
			cb(d);
			return this;
		}
		addButton(cb: (b: ButtonComponent) => void) {
			const b = makeButton();
			capturedButtons.push(b);
			cb(b);
			return this;
		}
	}

	class MockPluginSettingTab {
		app: unknown;
		plugin: unknown;
		containerEl: { empty: ReturnType<typeof vi.fn> };
		constructor(app: unknown, plugin: unknown) {
			this.app = app;
			this.plugin = plugin;
			this.containerEl = { empty: vi.fn() };
		}
	}

	return {
		Notice: noticeSpy,
		requestUrl: requestUrlMock,
		App: class {},
		Plugin: class {},
		PluginSettingTab: MockPluginSettingTab,
		Setting: MockSetting,
	};
});

import { ObsimailSettingTab } from "../settings-tab";

function makePlugin() {
	return {
		app: {},
		settings: {
			apiUrl: "https://api.obsimail.com",
			apiToken: "tok",
			pollingIntervalMinutes: 5,
			targetFolder: "Obsimail",
		},
		saveSettings: vi.fn().mockResolvedValue(undefined),
		restartPolling: vi.fn(),
	};
}

describe("ObsimailSettingTab", () => {
	let plugin: ReturnType<typeof makePlugin>;

	beforeEach(() => {
		vi.resetAllMocks();
		noticeSpy.mockReturnValue({});
		plugin = makePlugin();
		capturedTexts.length = 0;
		capturedDropdowns.length = 0;
		capturedButtons.length = 0;
	});

	it("constructs and sets plugin reference", () => {
		const tab = new ObsimailSettingTab(plugin.app as never, plugin as never);
		expect((tab as unknown as { plugin: unknown }).plugin).toBe(plugin);
	});

	it("display empties the container element", () => {
		const tab = new ObsimailSettingTab(plugin.app as never, plugin as never);
		tab.display();
		const el = (tab as unknown as { containerEl: { empty: ReturnType<typeof vi.fn> } }).containerEl;
		expect(el.empty).toHaveBeenCalled();
	});

	describe("settings callbacks", () => {
		let tab: ObsimailSettingTab;

		beforeEach(() => {
			tab = new ObsimailSettingTab(plugin.app as never, plugin as never);
			tab.display();
		});

		it("apiUrl onChange normalizes trailing slashes", async () => {
			await capturedTexts[0]._cb("https://api.obsimail.com/v2/");
			expect(plugin.settings.apiUrl).toBe("https://api.obsimail.com/v2");
			expect(plugin.saveSettings).toHaveBeenCalled();
		});

		it("apiUrl onChange falls back to default when blank", async () => {
			await capturedTexts[0]._cb("   ");
			expect(plugin.settings.apiUrl).toBe("https://api.obsimail.com");
		});

		it("apiToken onChange trims whitespace", async () => {
			await capturedTexts[1]._cb("  my-token  ");
			expect(plugin.settings.apiToken).toBe("my-token");
			expect(plugin.saveSettings).toHaveBeenCalled();
		});

		it("targetFolder onChange trims whitespace", async () => {
			await capturedTexts[2]._cb("  MyFolder  ");
			expect(plugin.settings.targetFolder).toBe("MyFolder");
			expect(plugin.saveSettings).toHaveBeenCalled();
		});

		it("targetFolder onChange falls back to 'Obsimail' when blank", async () => {
			await capturedTexts[2]._cb("   ");
			expect(plugin.settings.targetFolder).toBe("Obsimail");
		});

		it("pollingInterval onChange parses int and restarts polling", async () => {
			await capturedDropdowns[0]._cb("10");
			expect(plugin.settings.pollingIntervalMinutes).toBe(10);
			expect(plugin.saveSettings).toHaveBeenCalled();
			expect(plugin.restartPolling).toHaveBeenCalled();
		});

		it("test connection button shows success notice on 200", async () => {
			requestUrlMock.mockResolvedValue({ status: 200 });
			await capturedButtons[0]._cb();
			expect(noticeSpy).toHaveBeenCalledWith("Obsimail: connection successful");
		});

		it("test connection button shows auth notice on 401", async () => {
			requestUrlMock.mockResolvedValue({ status: 401 });
			await capturedButtons[0]._cb();
			expect(noticeSpy).toHaveBeenCalledWith(
				"Obsimail: authentication failed — please check your API token"
			);
		});

		it("test connection button shows unexpected status notice", async () => {
			requestUrlMock.mockResolvedValue({ status: 500 });
			await capturedButtons[0]._cb();
			expect(noticeSpy).toHaveBeenCalledWith("Obsimail: unexpected response (500)");
		});

		it("test connection button shows network error notice on fetch failure", async () => {
			requestUrlMock.mockRejectedValue(new Error("Network error"));
			await capturedButtons[0]._cb();
			expect(noticeSpy).toHaveBeenCalledWith(
				`Obsimail: could not reach ${plugin.settings.apiUrl} — check API URL in settings`
			);
		});
	});
});
