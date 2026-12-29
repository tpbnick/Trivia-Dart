import type { SupabaseClient } from "@supabase/supabase-js";
import {
	OPEN_TRIVIA_DB_TOKEN_URL,
	resolveCategoryLabel,
	TRIVIA_DART_CATEGORIES,
} from "../constants/trivia";
import { getSupabaseClient } from "../lib/supabase";
import type {
	NormalizedQuestion,
	OpenTdbResponse,
	OpenTdbTokenResponse,
	TriviaApiV2Question,
	TriviaDartRow,
	TriviaSourceId,
} from "../types/trivia";
import {
	arrangeAnswers,
	buildOpenTdbUrl,
	buildTriviaApiV2Url,
	decodeHTML,
	normalizeDifficulty,
} from "../utils/trivia";

const DEFAULT_BATCH_SIZE = 10;
const DEFAULT_OPEN_TDB_COOLDOWN_MS = 5100;

interface TriviaServiceOptions {
	fetchFn?: typeof fetch;
	getSupabase?: () => Promise<SupabaseClient | null> | SupabaseClient | null;
	batchSize?: number;
	openTdbCooldownMs?: number;
}

let questionSeq = 0;

function nextQuestionId(prefix: string): string {
	questionSeq += 1;
	return `${prefix}-${Date.now()}-${questionSeq}`;
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
	if (ms <= 0) {
		return Promise.resolve();
	}
	if (signal?.aborted) {
		return Promise.reject(new DOMException("Aborted", "AbortError"));
	}
	return new Promise((resolve, reject) => {
		const onAbort = () => {
			clearTimeout(timer);
			reject(new DOMException("Aborted", "AbortError"));
		};
		const timer = setTimeout(() => {
			signal?.removeEventListener("abort", onAbort);
			resolve();
		}, ms);
		signal?.addEventListener("abort", onAbort, { once: true });
	});
}

export class TriviaService {
	private readonly queue = new Map<string, NormalizedQuestion[]>();
	private openTdbToken: string | null = null;
	private openTdbTokenPromise: Promise<string | null> | null = null;
	private lastOpenTdbFetchAt = 0;
	private readonly fetchFn: typeof fetch;
	private readonly getSupabase: () => Promise<SupabaseClient | null> | SupabaseClient | null;
	private readonly batchSize: number;
	private readonly openTdbCooldownMs: number;

	constructor(options: TriviaServiceOptions = {}) {
		this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args));
		this.getSupabase = options.getSupabase ?? getSupabaseClient;
		this.batchSize = options.batchSize ?? DEFAULT_BATCH_SIZE;
		this.openTdbCooldownMs = options.openTdbCooldownMs ?? DEFAULT_OPEN_TDB_COOLDOWN_MS;
	}

	private cacheKey(source: TriviaSourceId, category: string): string {
		return `${source}::${category}`;
	}

	clearCache(): void {
		this.queue.clear();
	}

	resetSession(): void {
		this.queue.clear();
		this.openTdbToken = null;
		this.openTdbTokenPromise = null;
		this.lastOpenTdbFetchAt = 0;
	}

	getQueuedCount(source: TriviaSourceId, category: string): number {
		return this.queue.get(this.cacheKey(source, category))?.length ?? 0;
	}

	async getNextQuestion(
		source: TriviaSourceId,
		category: string,
		signal?: AbortSignal,
	): Promise<NormalizedQuestion> {
		const key = this.cacheKey(source, category);
		const existing = this.queue.get(key);
		if (existing && existing.length > 0) {
			const next = existing.shift();
			if (next) {
				return next;
			}
		}

		const fetched = await this.fetchBatch(source, category, signal);
		const [first, ...rest] = fetched;
		if (!first) {
			throw new Error("No trivia questions were returned.");
		}

		if (rest.length > 0) {
			this.queue.set(key, rest);
		}

		return first;
	}

	private async fetchBatch(
		source: TriviaSourceId,
		category: string,
		signal?: AbortSignal,
	): Promise<NormalizedQuestion[]> {
		switch (source) {
			case "TriviaDart":
				return this.fetchTriviaDart(category, signal);
			case "Open Trivia DB":
				return this.fetchOpenTdb(category, signal);
			case "The Trivia API":
				return this.fetchTheTriviaApiV2(category, signal);
		}
	}

	private async fetchTriviaDart(
		category: string,
		signal?: AbortSignal,
	): Promise<NormalizedQuestion[]> {
		const client = await this.getSupabase();
		if (!client) {
			throw new Error("TriviaDart backend is not configured.");
		}

		const categoryValue = String(TRIVIA_DART_CATEGORIES[category] ?? "");
		const query = client.rpc("get_random_question", {
			input_category: categoryValue,
		});
		const { data, error } =
			signal && typeof query.abortSignal === "function"
				? await query.abortSignal(signal)
				: await query;

		if (error) {
			throw new Error(`Error fetching data from TriviaDart: ${error.message}`);
		}

		const rows = (Array.isArray(data) ? data : data ? [data] : []) as TriviaDartRow[];
		if (rows.length === 0) {
			throw new Error("No questions found for this category.");
		}

		return rows.map((row) => {
			const correctAnswer = decodeHTML(row.answer);
			const incorrectAnswers = (row.incorrect_answers ?? []).map((ans) => decodeHTML(ans));
			const rawCategory = row.category ?? (category === "Any" ? "General" : category);
			return {
				id: row.id !== undefined ? `td-${row.id}` : nextQuestionId("td"),
				question: decodeHTML(row.question),
				correctAnswer,
				options: arrangeAnswers([...incorrectAnswers, correctAnswer]),
				category: resolveCategoryLabel("TriviaDart", rawCategory),
				source: "TriviaDart",
			};
		});
	}

	private async fetchTheTriviaApiV2(
		category: string,
		signal?: AbortSignal,
	): Promise<NormalizedQuestion[]> {
		const url = buildTriviaApiV2Url(category, this.batchSize);
		const response = await this.fetchFn(url, { signal });

		if (response.status === 429) {
			throw new Error("Rate limited by The Trivia API. Please wait a moment and try again.");
		}
		if (!response.ok) {
			throw new Error(`The Trivia API error (HTTP ${response.status}).`);
		}

		const data = (await response.json()) as TriviaApiV2Question[];
		if (!Array.isArray(data) || data.length === 0) {
			throw new Error("No questions received from The Trivia API.");
		}

		return data.map((item) => {
			const correctAnswer = decodeHTML(item.correctAnswer ?? "");
			const incorrectAnswers = (item.incorrectAnswers ?? []).map((ans) => decodeHTML(ans));
			const questionText =
				typeof item.question === "string"
					? decodeHTML(item.question)
					: decodeHTML(item.question?.text ?? "");

			return {
				id: item.id || nextQuestionId("tta"),
				question: questionText,
				correctAnswer,
				options: arrangeAnswers([correctAnswer, ...incorrectAnswers]),
				category: resolveCategoryLabel("The Trivia API", item.category),
				difficulty: normalizeDifficulty(item.difficulty),
				source: "The Trivia API",
			};
		});
	}

	private async getOrRequestOpenTdbToken(signal?: AbortSignal): Promise<string | null> {
		if (signal?.aborted) {
			throw new DOMException("Aborted", "AbortError");
		}
		if (this.openTdbToken) {
			return this.openTdbToken;
		}
		if (!this.openTdbTokenPromise) {
			this.openTdbTokenPromise = (async () => {
				try {
					const response = await this.fetchFn(`${OPEN_TRIVIA_DB_TOKEN_URL}?command=request`);
					if (!response.ok) return null;
					const data = (await response.json()) as OpenTdbTokenResponse;
					if (data.response_code === 0 && data.token) {
						this.openTdbToken = data.token;
						return data.token;
					}
					return null;
				} catch {
					return null;
				} finally {
					this.openTdbTokenPromise = null;
				}
			})();
		}

		const token = await this.openTdbTokenPromise;
		if (signal?.aborted) {
			throw new DOMException("Aborted", "AbortError");
		}
		return token;
	}

	private async resetOpenTdbToken(signal?: AbortSignal): Promise<void> {
		if (!this.openTdbToken) return;
		const tokenToReset = this.openTdbToken;
		this.openTdbToken = null;
		try {
			await this.fetchFn(
				`${OPEN_TRIVIA_DB_TOKEN_URL}?command=reset&token=${encodeURIComponent(tokenToReset)}`,
				{ signal },
			);
			this.openTdbToken = tokenToReset;
		} catch {
			// If reset fails, the next request will fetch without or acquire a fresh token
		}
	}

	private async waitForOpenTdbCooldown(signal?: AbortSignal): Promise<void> {
		if (this.openTdbCooldownMs <= 0 || this.lastOpenTdbFetchAt === 0) {
			return;
		}
		const elapsed = Date.now() - this.lastOpenTdbFetchAt;
		const remaining = this.openTdbCooldownMs - elapsed;
		if (remaining > 0) {
			await waitAbortable(remaining, signal);
		}
	}

	private async fetchOpenTdb(
		category: string,
		signal?: AbortSignal,
		attempt = 0,
	): Promise<NormalizedQuestion[]> {
		const token = await this.getOrRequestOpenTdbToken(signal);
		await this.waitForOpenTdbCooldown(signal);

		const amount = attempt === 0 ? this.batchSize : 1;
		const url = buildOpenTdbUrl(category, amount, token);

		this.lastOpenTdbFetchAt = Date.now();
		const response = await this.fetchFn(url, { signal });
		if (response.status === 429) {
			throw new Error("Rate limited by Open Trivia DB (1 request per 5 seconds). Please wait.");
		}
		if (!response.ok) {
			throw new Error(`Open Trivia DB error (HTTP ${response.status}).`);
		}

		const data = (await response.json()) as OpenTdbResponse;

		if (data.response_code === 5) {
			throw new Error("Rate limited by Open Trivia DB (1 request per 5 seconds). Please wait.");
		}

		if (data.response_code === 3 || data.response_code === 4) {
			if (attempt === 0) {
				if (data.response_code === 4) {
					await this.resetOpenTdbToken(signal);
				} else {
					this.openTdbToken = null;
				}
				return this.fetchOpenTdb(category, signal, attempt + 1);
			}
		}

		if (data.response_code === 1 && attempt === 0 && amount > 1) {
			return this.fetchOpenTdb(category, signal, attempt + 1);
		}

		if (!data.results || data.results.length === 0) {
			throw new Error("No questions available from Open Trivia DB for this category.");
		}

		return data.results.map((item) => {
			const correctAnswer = decodeHTML(item.correct_answer ?? "");
			const incorrectAnswers = (item.incorrect_answers ?? []).map((ans) => decodeHTML(ans));

			return {
				id: nextQuestionId("otdb"),
				question: decodeHTML(item.question),
				correctAnswer,
				options: arrangeAnswers([correctAnswer, ...incorrectAnswers]),
				category: decodeHTML(item.category),
				difficulty: normalizeDifficulty(item.difficulty),
				source: "Open Trivia DB",
			};
		});
	}
}

export const triviaService = new TriviaService();
