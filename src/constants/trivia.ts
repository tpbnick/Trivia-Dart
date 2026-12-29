import type { TriviaCategoryMap, TriviaSourceId } from "../types/trivia";

export const THE_TRIVIA_API_BASE_URL = "https://the-trivia-api.com/v2/questions";
export const OPEN_TRIVIA_DB_BASE_URL = "https://opentdb.com/api.php";
export const OPEN_TRIVIA_DB_TOKEN_URL = "https://opentdb.com/api_token.php";

export const TRIVIA_DB_CATEGORIES: TriviaCategoryMap = {
	Any: "",
	"Art & Literature": "arts_and_literature",
	"Film & TV": "film_and_tv",
	"Food & Drink": "food_and_drink",
	"General Knowledge": "general_knowledge",
	Geography: "geography",
	History: "history",
	Music: "music",
	Science: "science",
	"Society & Culture": "society_and_culture",
	"Sports & Leisure": "sport_and_leisure",
};

export const OPEN_TRIVIA_CATEGORIES: TriviaCategoryMap = {
	Any: 0,
	Books: 10,
	Film: 11,
	"General Knowledge": 9,
	Geography: 22,
	History: 23,
	Music: 12,
	Mythology: 20,
	Politics: 24,
	"Science & Nature": 17,
	Sports: 21,
	Technology: 18,
	Television: 14,
	"Video Games": 15,
};

export const TRIVIA_DART_CATEGORIES: TriviaCategoryMap = {
	Any: "",
	Animals: "animals",
	Celebrities: "celebrities",
	Entertainment: "entertainment",
	"For Kids": "for-kids",
	General: "general",
	Geography: "geography",
	History: "history",
	Hobbies: "hobbies",
	Humanities: "humanities",
	Literature: "literature",
	Movies: "movies",
	Music: "music",
	People: "people",
	"Science & Technology": "science-technology",
	Sports: "sports",
	Television: "television",
	"Video Games": "video-games",
	World: "world",
};

export function getAvailableSources(triviaDartEnabled: boolean): TriviaSourceId[] {
	return triviaDartEnabled
		? ["TriviaDart", "The Trivia API", "Open Trivia DB"]
		: ["The Trivia API", "Open Trivia DB"];
}

export function getCategoriesForSource(source: TriviaSourceId): TriviaCategoryMap {
	switch (source) {
		case "Open Trivia DB":
			return OPEN_TRIVIA_CATEGORIES;
		case "TriviaDart":
			return TRIVIA_DART_CATEGORIES;
		default:
			return TRIVIA_DB_CATEGORIES;
	}
}

export function formatCategoryLabel(raw: string): string {
	if (!raw) return "General";
	const normalized = raw.replace(/[_-]+/g, " ").trim();
	return normalized
		.split(/\s+/)
		.map((word) => {
			const lower = word.toLowerCase();
			if (lower === "and") return "&";
			if (lower === "tv") return "TV";
			return word.charAt(0).toUpperCase() + word.slice(1);
		})
		.join(" ");
}

export function resolveCategoryLabel(source: TriviaSourceId, raw: string): string {
	if (!raw) return "General";
	const categories = getCategoriesForSource(source);
	const normalizedRaw = raw.trim().toLowerCase();

	for (const [label, slug] of Object.entries(categories)) {
		if (label === "Any") continue;
		if (String(slug).toLowerCase() === normalizedRaw || label.toLowerCase() === normalizedRaw) {
			return label;
		}
	}

	return formatCategoryLabel(raw);
}
