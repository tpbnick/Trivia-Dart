import { Check, Minus, Plus, RotateCcw } from "lucide-react";
import { useMemo } from "react";
import { Toaster } from "sonner";
import { AVAILABLE_FONTS, AVAILABLE_THEMES, FONT_SIZE, isDarkTheme } from "../constants/settings";
import { SETTINGS_TOASTER_ID } from "../hooks/useSettings";
import type { Font, SettingsState, Theme } from "../types/settings";
import Modal from "./ui/Modal";
import SelectField from "./ui/SelectField";

interface SettingsDialogProps {
	open: boolean;
	onClose: () => void;
	settings: SettingsState;
	onThemeChange: (theme: Theme) => void;
	onFontChange: (font: Font) => void;
	onStepFontSize: (action: "increment" | "decrement") => void;
	onResetSettings: () => void;
}

function capitalize(str: string): string {
	return str.charAt(0).toUpperCase() + str.slice(1);
}

const SettingsDialog = ({
	open,
	onClose,
	settings,
	onThemeChange,
	onFontChange,
	onStepFontSize,
	onResetSettings,
}: SettingsDialogProps) => {
	const fontOptions = useMemo(
		() =>
			AVAILABLE_FONTS.map((font) => ({
				value: font,
				label: font,
				style: { fontFamily: font },
			})),
		[],
	);
	const toastTheme = isDarkTheme(settings.theme) ? "dark" : "light";

	return (
		<Modal
			open={open}
			onClose={onClose}
			title="Settings"
			closeLabel="Close settings"
			overlay={
				<Toaster
					id={SETTINGS_TOASTER_ID}
					position="bottom-center"
					theme={toastTheme}
					richColors
					visibleToasts={1}
				/>
			}
			footer={
				<div className="flex w-full items-center justify-between gap-2">
					<button type="button" onClick={onResetSettings} className="btn btn-ghost btn-sm gap-1.5">
						<RotateCcw className="size-4" aria-hidden="true" />
						Reset Defaults
					</button>
					<button type="button" onClick={onClose} className="btn btn-primary btn-sm px-5">
						Done
					</button>
				</div>
			}
		>
			<div className="space-y-5">
				<div className="flex flex-col gap-2">
					<div className="flex items-center justify-between">
						<span className="text-xs font-semibold uppercase tracking-wide text-base-content/70">
							Theme
						</span>
						<span className="badge badge-sm badge-soft badge-primary font-medium">
							{capitalize(settings.theme)}
						</span>
					</div>

					<fieldset className="grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-56 overflow-y-auto rounded-box border border-base-content/15 bg-base-200/40 p-2">
						<legend className="sr-only">Select theme</legend>
						{AVAILABLE_THEMES.map((theme) => {
							const isActive = settings.theme === theme;
							return (
								<button
									key={theme}
									type="button"
									aria-pressed={isActive}
									data-theme={theme}
									onClick={() => onThemeChange(theme)}
									className={`group flex flex-col gap-1.5 rounded-field border bg-base-100 px-2.5 py-2 text-left text-base-content transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-primary focus-visible:outline-offset-2 ${
										isActive
											? "border-primary ring-2 ring-primary/50"
											: "border-base-content/15 hover:border-primary/60"
									}`}
								>
									<div className="flex items-center justify-between gap-1 w-full">
										<span className="truncate text-xs font-semibold">{capitalize(theme)}</span>
										{isActive && (
											<Check className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
										)}
									</div>
									<div className="flex items-center gap-1" aria-hidden="true">
										<span className="h-2.5 w-2.5 rounded-full bg-primary" />
										<span className="h-2.5 w-2.5 rounded-full bg-secondary" />
										<span className="h-2.5 w-2.5 rounded-full bg-accent" />
										<span className="h-2.5 w-2.5 rounded-full bg-neutral" />
									</div>
								</button>
							);
						})}
					</fieldset>
				</div>

				<SelectField
					id="font-select"
					label="Font"
					value={settings.font}
					options={fontOptions}
					selectStyle={{ fontFamily: settings.font }}
					onChange={(value) => onFontChange(value as Font)}
				/>

				<div className="flex flex-col gap-2">
					<span className="text-xs font-semibold uppercase tracking-wide text-base-content/70">
						Font Size
					</span>
					<div className="flex items-center justify-between rounded-field border border-base-content/18 bg-base-200/40 px-3 py-2">
						<button
							type="button"
							onClick={() => onStepFontSize("decrement")}
							className="btn btn-sm btn-square btn-ghost border border-base-content/15 hover:border-primary"
							disabled={settings.fontSize <= FONT_SIZE.MIN}
							aria-label="Decrease font size"
						>
							<Minus className="size-4" aria-hidden="true" />
						</button>
						<span className="text-base font-mono font-semibold tabular-nums">
							{settings.fontSize}px
						</span>
						<button
							type="button"
							onClick={() => onStepFontSize("increment")}
							className="btn btn-sm btn-square btn-ghost border border-base-content/15 hover:border-primary"
							disabled={settings.fontSize >= FONT_SIZE.MAX}
							aria-label="Increase font size"
						>
							<Plus className="size-4" aria-hidden="true" />
						</button>
					</div>
				</div>
			</div>
		</Modal>
	);
};

export default SettingsDialog;
