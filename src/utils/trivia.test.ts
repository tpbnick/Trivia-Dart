import { describe, expect, it } from "vitest";
import {
	arrangeAnswers,
	buildOpenTdbUrl,
	buildTriviaApiV2Url,
	decodeHTML,
	handleTriviaError,
	isAbortError,
	normalizeDifficulty,
	shuffleAnswers,
} from "./trivia";

describe("trivia utils", () => {
	it("decodes HTML entities cleanly while preserving literal angle-bracket tags", () => {
		expect(decodeHTML("What&#039;s &quot;2 &amp; 2&quot;?")).toBe('What\'s "2 & 2"?');
		expect(decodeHTML("What do <a> &amp; &lt;b&gt; do?")).toBe("What do <a> & <b> do?");
		expect(decodeHTML("Plain text")).toBe("Plain text");
	});

	it("keeps True before False while preserving original casing", () => {
		expect(arrangeAnswers(["False", "True"])).toEqual(["True", "False"]);
		expect(arrangeAnswers(["True", "False"])).toEqual(["True", "False"]);
		expect(arrangeAnswers(["false", "true"])).toEqual(["true", "false"]);
	});

	it("preserves all options when shuffling multiple-choice answers", () => {
		const input = ["A", "B", "C", "D"];
		const result = shuffleAnswers(input);
		expect(result).toHaveLength(4);
		expect([...result].sort()).toEqual(input);
		expect(result).not.toBe(input);
	});

	it("builds The Trivia API v2 URLs with optional category", () => {
		expect(buildTriviaApiV2Url("Any", 10)).toBe("https://the-trivia-api.com/v2/questions?limit=10");
		expect(buildTriviaApiV2Url("Science", 5)).toBe(
			"https://the-trivia-api.com/v2/questions?limit=5&categories=science",
		);
	});

	it("builds OpenTDB URLs with optional category and token", () => {
		expect(buildOpenTdbUrl("Any", 10, null)).toBe("https://opentdb.com/api.php?amount=10");
		expect(buildOpenTdbUrl("History", 10, "tok123")).toBe(
			"https://opentdb.com/api.php?amount=10&category=23&token=tok123",
		);
	});

	it("normalizes difficulty values", () => {
		expect(normalizeDifficulty("EASY")).toBe("easy");
		expect(normalizeDifficulty("medium")).toBe("medium");
		expect(normalizeDifficulty("Hard")).toBe("hard");
		expect(normalizeDifficulty("unknown")).toBeUndefined();
	});

	it("detects AbortError and formats errors", () => {
		const abortErr = new DOMException("Aborted", "AbortError");
		expect(isAbortError(abortErr)).toBe(true);
		expect(isAbortError(new Error("Other"))).toBe(false);
		expect(handleTriviaError(new Error("Boom"))).toBe("Boom");
		expect(handleTriviaError("raw")).toBe("An unknown error occurred while fetching trivia.");
	});
});
