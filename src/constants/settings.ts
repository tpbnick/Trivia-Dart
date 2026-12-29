import type { Font, Theme } from "../types/settings";

export const AVAILABLE_THEMES: readonly Theme[] = [
	"abyss",
	"acid",
	"aqua",
	"autumn",
	"black",
	"bumblebee",
	"business",
	"caramellatte",
	"coffee",
	"corporate",
	"cmyk",
	"cupcake",
	"cyberpunk",
	"dark",
	"dim",
	"dracula",
	"emerald",
	"fantasy",
	"forest",
	"garden",
	"halloween",
	"lemonade",
	"light",
	"lofi",
	"luxury",
	"night",
	"nord",
	"pastel",
	"retro",
	"silk",
	"sunset",
	"synthwave",
	"valentine",
	"wireframe",
	"winter",
] as const;

export const AVAILABLE_FONTS: readonly Font[] = [
	"Roboto",
	"Roboto Mono",
	"Sono",
	"Montserrat",
	"Times New Roman",
] as const;

export const DARK_THEMES: ReadonlySet<Theme> = new Set<Theme>([
	"abyss",
	"aqua",
	"black",
	"business",
	"coffee",
	"dark",
	"dim",
	"dracula",
	"forest",
	"halloween",
	"luxury",
	"night",
	"sunset",
	"synthwave",
]);

export function isDarkTheme(theme: Theme): boolean {
	return DARK_THEMES.has(theme);
}

export const FONT_SIZE = {
	MIN: 12,
	MAX: 24,
	STEP: 2,
} as const;
