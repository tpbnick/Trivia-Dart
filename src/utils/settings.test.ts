import { beforeEach, describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "../types/settings";
import { applySettings, clampFontSize, loadSettings, saveSettings } from "./settings";

describe("settings utils", () => {
	beforeEach(() => {
		localStorage.clear();
		document.documentElement.removeAttribute("data-theme");
		document.documentElement.style.fontFamily = "";
		document.documentElement.style.fontSize = "";
	});

	it("falls back to defaults when storage is empty", () => {
		expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
	});

	it("sanitizes invalid theme, font, and out-of-range font size", () => {
		localStorage.setItem("selectedTheme", "not-a-real-theme");
		localStorage.setItem("selectedFont", "Comic Sans");
		localStorage.setItem("selectedFontSize", "999");

		expect(loadSettings()).toEqual({
			theme: DEFAULT_SETTINGS.theme,
			font: DEFAULT_SETTINGS.font,
			fontSize: 24,
		});
	});

	it("clamps NaN and low font sizes safely", () => {
		expect(clampFontSize(Number.NaN)).toBe(DEFAULT_SETTINGS.fontSize);
		expect(clampFontSize(4)).toBe(12);
		expect(clampFontSize(40)).toBe(24);
	});

	it("saves and applies valid settings to documentElement", () => {
		const custom = { theme: "dracula", font: "Montserrat", fontSize: 18 } as const;
		saveSettings(custom);
		expect(loadSettings()).toEqual(custom);

		applySettings(custom);
		expect(document.documentElement.getAttribute("data-theme")).toBe("dracula");
		expect(document.documentElement.style.fontFamily).toBe("Montserrat");
		expect(document.documentElement.style.fontSize).toBe("18px");
	});

	it("syncs meta theme-color when document background is set", () => {
		const meta = document.createElement("meta");
		meta.name = "theme-color";
		meta.content = "#000000";
		document.head.appendChild(meta);
		document.documentElement.style.backgroundColor = "rgb(40, 42, 54)";

		applySettings({ theme: "dracula", font: "Roboto", fontSize: 16 });
		expect(meta.getAttribute("content")).toBe("rgb(40, 42, 54)");

		meta.remove();
		document.documentElement.style.backgroundColor = "";
	});
});
