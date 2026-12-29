import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { FONT_SIZE } from "../constants/settings";
import { DEFAULT_SETTINGS, type Font, type SettingsState, type Theme } from "../types/settings";
import { applySettings, loadSettings, saveSettings } from "../utils/settings";

export const SETTINGS_TOASTER_ID = "settings";

export function useSettings() {
	const [settings, setSettings] = useState<SettingsState>(loadSettings);

	useEffect(() => {
		applySettings(settings);
	}, [settings]);

	const setTheme = useCallback((theme: Theme) => {
		setSettings((prev) => {
			const next = { ...prev, theme };
			saveSettings(next);
			return next;
		});
	}, []);

	const setFont = useCallback((font: Font) => {
		setSettings((prev) => {
			const next = { ...prev, font };
			saveSettings(next);
			return next;
		});
	}, []);

	const stepFontSize = useCallback((action: "increment" | "decrement") => {
		setSettings((prev) => {
			const candidate =
				action === "increment" ? prev.fontSize + FONT_SIZE.STEP : prev.fontSize - FONT_SIZE.STEP;
			if (candidate < FONT_SIZE.MIN || candidate > FONT_SIZE.MAX) {
				return prev;
			}
			const next = { ...prev, fontSize: candidate };
			saveSettings(next);
			return next;
		});
	}, []);

	const resetSettings = useCallback(() => {
		saveSettings(DEFAULT_SETTINGS);
		setSettings(DEFAULT_SETTINGS);
		toast.success("Settings reset to defaults", {
			id: "settings-feedback",
			toasterId: SETTINGS_TOASTER_ID,
			duration: 1800,
		});
	}, []);

	return {
		settings,
		setTheme,
		setFont,
		stepFontSize,
		resetSettings,
	};
}
