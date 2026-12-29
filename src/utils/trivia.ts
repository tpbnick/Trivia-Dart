import {
	OPEN_TRIVIA_CATEGORIES,
	OPEN_TRIVIA_DB_BASE_URL,
	THE_TRIVIA_API_BASE_URL,
	TRIVIA_DB_CATEGORIES,
} from "../constants/trivia";
import type { QuestionDifficulty } from "../types/trivia";

export function decodeHTML(html: string): string {
	if (!html?.includes("&")) {
		return html;
	}
	// Escape raw "<" before parsing so literal tags in tech trivia (e.g. "<a> &amp; <b>")
	// are preserved as text while all named/numeric HTML entities are decoded safely.
	const safeHtml = html.replaceAll("<", "&lt;");
	if (typeof DOMParser !== "undefined") {
		const doc = new DOMParser().parseFromString(safeHtml, "text/html");
		return doc.documentElement.textContent ?? html;
	}
	const textarea = document.createElement("textarea");
	textarea.innerHTML = safeHtml;
	return textarea.value;
}

/** Fisher–Yates shuffle for uniform random ordering. */
export function shuffleAnswers(array: readonly string[]): string[] {
	const shuffled = [...array];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		const current = shuffled[i];
		const swap = shuffled[j];
		if (current !== undefined && swap !== undefined) {
			shuffled[i] = swap;
			shuffled[j] = current;
		}
	}
	return shuffled;
}

/** Keeps True/False options in canonical True-first order (preserving original casing); shuffles all others. */
export function arrangeAnswers(array: readonly string[]): string[] {
	const unique = Array.from(new Set(array));
	if (unique.length === 2) {
		const trueOption = unique.find((item) => item.trim().toLowerCase() === "true");
		const falseOption = unique.find((item) => item.trim().toLowerCase() === "false");
		if (trueOption !== undefined && falseOption !== undefined) {
			return [trueOption, falseOption];
		}
	}
	return shuffleAnswers(unique);
}

export function buildTriviaApiV2Url(selectedCategory: string, limit = 10): string {
	const url = new URL(THE_TRIVIA_API_BASE_URL);
	url.searchParams.set("limit", String(limit));
	if (selectedCategory !== "Any") {
		const categorySlug = TRIVIA_DB_CATEGORIES[selectedCategory];
		if (categorySlug) {
			url.searchParams.set("categories", String(categorySlug));
		}
	}
	return url.toString();
}

export function buildOpenTdbUrl(
	selectedCategory: string,
	amount = 10,
	token?: string | null,
): string {
	const url = new URL(OPEN_TRIVIA_DB_BASE_URL);
	url.searchParams.set("amount", String(amount));
	if (selectedCategory !== "Any") {
		const categoryId = OPEN_TRIVIA_CATEGORIES[selectedCategory];
		if (categoryId) {
			url.searchParams.set("category", String(categoryId));
		}
	}
	if (token) {
		url.searchParams.set("token", token);
	}
	return url.toString();
}

export function normalizeDifficulty(value?: string): QuestionDifficulty | undefined {
	if (!value) return undefined;
	const lower = value.toLowerCase();
	if (lower === "easy" || lower === "medium" || lower === "hard") {
		return lower;
	}
	return undefined;
}

export function isAbortError(error: unknown): boolean {
	return (
		(error instanceof DOMException && error.name === "AbortError") ||
		(error instanceof Error && error.name === "AbortError")
	);
}

export function handleTriviaError(error: unknown): string {
	if (error instanceof Error) {
		return error.message;
	}
	return "An unknown error occurred while fetching trivia.";
}
