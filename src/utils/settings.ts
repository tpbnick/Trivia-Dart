import { AVAILABLE_FONTS, AVAILABLE_THEMES, FONT_SIZE } from "../constants/settings";
import { DEFAULT_SETTINGS, type Font, type SettingsState, type Theme } from "../types/settings";

const STORAGE_KEYS = {
	THEME: "selectedTheme",
	FONT: "selectedFont",
	FONT_SIZE: "selectedFontSize",
} as const;

export function isValidTheme(value: string | null): value is Theme {
	return value !== null && (AVAILABLE_THEMES as readonly string[]).includes(value);
}

export function isValidFont(value: string | null): value is Font {
	return value !== null && (AVAILABLE_FONTS as readonly string[]).includes(value);
}

export function clampFontSize(size: number): number {
	if (Number.isNaN(size)) {
		return DEFAULT_SETTINGS.fontSize;
	}
	return Math.min(FONT_SIZE.MAX, Math.max(FONT_SIZE.MIN, size));
}

export function loadSettings(): SettingsState {
	try {
		const storedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
		const storedFont = localStorage.getItem(STORAGE_KEYS.FONT);
		const storedFontSize = Number.parseInt(localStorage.getItem(STORAGE_KEYS.FONT_SIZE) ?? "", 10);

		return {
			theme: isValidTheme(storedTheme) ? storedTheme : DEFAULT_SETTINGS.theme,
			font: isValidFont(storedFont) ? storedFont : DEFAULT_SETTINGS.font,
			fontSize: clampFontSize(storedFontSize),
		};
	} catch {
		return DEFAULT_SETTINGS;
	}
}

export function saveSettings(settings: SettingsState): void {
	try {
		localStorage.setItem(STORAGE_KEYS.THEME, settings.theme);
		localStorage.setItem(STORAGE_KEYS.FONT, settings.font);
		localStorage.setItem(STORAGE_KEYS.FONT_SIZE, String(settings.fontSize));
	} catch {
		// Ignore storage quota or private-mode errors
	}
}

export function applySettings(settings: SettingsState): void {
	document.documentElement.style.fontFamily = settings.font;
	document.documentElement.setAttribute("data-theme", settings.theme);
	document.documentElement.style.fontSize = `${settings.fontSize}px`;

	const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
	if (themeMeta && typeof window !== "undefined") {
		const bg = window.getComputedStyle(document.documentElement).backgroundColor;
		if (bg && bg !== "rgba(0, 0, 0, 0)" && bg !== "transparent") {
			themeMeta.setAttribute("content", bg);
		}
	}
}
