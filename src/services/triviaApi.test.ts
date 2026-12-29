import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";
import { TriviaService } from "./triviaApi";

function jsonResponse(body: unknown, status = 200): Response {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json" },
	});
}

describe("TriviaService", () => {
	it("fetches The Trivia API v2 in batches, resolves exact category labels, and serves from queue", async () => {
		const fetchMock = vi.fn<typeof fetch>().mockResolvedValueOnce(
			jsonResponse([
				{
					id: "q1",
					category: "sport_and_leisure",
					difficulty: "easy",
					question: { text: "How many players are on a soccer team?" },
					correctAnswer: "11",
					incorrectAnswers: ["9", "10", "12"],
				},
				{
					id: "q2",
					category: "science",
					difficulty: "medium",
					question: { text: "What planet is closest to the Sun?" },
					correctAnswer: "Mercury",
					incorrectAnswers: ["Venus", "Mars", "Earth"],
				},
			]),
		);

		const service = new TriviaService({ fetchFn: fetchMock, batchSize: 2 });

		const first = await service.getNextQuestion("The Trivia API", "Sports & Leisure");
		expect(first.id).toBe("q1");
		expect(first.category).toBe("Sports & Leisure");
		expect(first.difficulty).toBe("easy");
		expect(service.getQueuedCount("The Trivia API", "Sports & Leisure")).toBe(1);

		const second = await service.getNextQuestion("The Trivia API", "Sports & Leisure");
		expect(second.id).toBe("q2");
		expect(second.category).toBe("Science");
		expect(fetchMock).toHaveBeenCalledTimes(1);
		expect(fetchMock.mock.calls[0]?.[0]).toBe(
			"https://the-trivia-api.com/v2/questions?limit=2&categories=sport_and_leisure",
		);
	});

	it("acquires an OpenTDB session token, decodes HTML, and orders True/False canonically", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(jsonResponse({ response_code: 0, token: "abc-token" }))
			.mockResolvedValueOnce(
				jsonResponse({
					response_code: 0,
					results: [
						{
							type: "boolean",
							difficulty: "easy",
							category: "Science &amp; Nature",
							question: "Earth&apos;s sky is blue.",
							correct_answer: "True",
							incorrect_answers: ["False"],
						},
					],
				}),
			);

		const service = new TriviaService({
			fetchFn: fetchMock,
			batchSize: 10,
			openTdbCooldownMs: 0,
		});
		const q = await service.getNextQuestion("Open Trivia DB", "Any");

		expect(q.category).toBe("Science & Nature");
		expect(q.question).toBe("Earth's sky is blue.");
		expect(q.options).toEqual(["True", "False"]);
		expect(fetchMock).toHaveBeenCalledTimes(2);
		expect(fetchMock.mock.calls[1]?.[0]).toContain("token=abc-token");
	});

	it("resets an exhausted OpenTDB token (response_code 4) and retries", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(jsonResponse({ response_code: 0, token: "tok-1" }))
			.mockResolvedValueOnce(jsonResponse({ response_code: 4, results: [] }))
			.mockResolvedValueOnce(jsonResponse({ response_code: 0, token: "tok-1" }))
			.mockResolvedValueOnce(
				jsonResponse({
					response_code: 0,
					results: [
						{
							type: "multiple",
							difficulty: "hard",
							category: "History",
							question: "Recovered question",
							correct_answer: "Yes",
							incorrect_answers: ["No", "Maybe", "Never"],
						},
					],
				}),
			);

		const service = new TriviaService({
			fetchFn: fetchMock,
			batchSize: 10,
			openTdbCooldownMs: 0,
		});
		const q = await service.getNextQuestion("Open Trivia DB", "History");
		expect(q.question).toBe("Recovered question");
		expect(fetchMock).toHaveBeenCalledTimes(4);
	});

	it("enforces an abortable cooldown between rapid OpenTDB fetches", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(jsonResponse({ response_code: 0, token: "tok-cool" }))
			.mockResolvedValueOnce(
				jsonResponse({
					response_code: 0,
					results: [
						{
							type: "boolean",
							difficulty: "easy",
							category: "History",
							question: "Q1",
							correct_answer: "True",
							incorrect_answers: ["False"],
						},
					],
				}),
			);

		const service = new TriviaService({
			fetchFn: fetchMock,
			batchSize: 1,
			openTdbCooldownMs: 5000,
		});
		await service.getNextQuestion("Open Trivia DB", "History");

		const controller = new AbortController();
		const pending = service.getNextQuestion("Open Trivia DB", "Books", controller.signal);
		controller.abort();

		await expect(pending).rejects.toMatchObject({ name: "AbortError" });
		// Should not have issued a second api.php call before cooldown completed
		expect(fetchMock).toHaveBeenCalledTimes(2);
	});

	it("surfaces a clear rate-limit error for OpenTDB HTTP 429", async () => {
		const fetchMock = vi
			.fn<typeof fetch>()
			.mockResolvedValueOnce(jsonResponse({ response_code: 0, token: "tok-1" }))
			.mockResolvedValueOnce(new Response("Too Many Requests", { status: 429 }));

		const service = new TriviaService({ fetchFn: fetchMock, openTdbCooldownMs: 0 });
		await expect(service.getNextQuestion("Open Trivia DB", "Any")).rejects.toThrow(/Rate limited/i);
	});

	it("queries Supabase RPC get_random_question with abortSignal and preserves exact category labels", async () => {
		const abortSignal = vi.fn().mockResolvedValue({
			data: [
				{
					id: 42,
					category: "science-technology",
					question: "What does HTTP stand for?",
					answer: "HyperText Transfer Protocol",
					incorrect_answers: [
						"High Transfer Text Protocol",
						"Hyper Terminal Transport Protocol",
						"Host Transfer Text Path",
					],
				},
			],
			error: null,
		});
		const rpc = vi.fn().mockReturnValue({ abortSignal });

		const mockClient = { rpc } as unknown as SupabaseClient;
		const service = new TriviaService({ getSupabase: () => mockClient });
		const controller = new AbortController();

		const q = await service.getNextQuestion(
			"TriviaDart",
			"Science & Technology",
			controller.signal,
		);
		expect(rpc).toHaveBeenCalledWith("get_random_question", {
			input_category: "science-technology",
		});
		expect(abortSignal).toHaveBeenCalledWith(controller.signal);
		expect(q.id).toBe("td-42");
		expect(q.category).toBe("Science & Technology");
		expect(q.options).toHaveLength(4);
		expect(q.options).toContain("HyperText Transfer Protocol");
	});

	it("throws a helpful error if TriviaDart is requested without a Supabase client", async () => {
		const service = new TriviaService({ getSupabase: () => null });
		await expect(service.getNextQuestion("TriviaDart", "Any")).rejects.toThrow(/not configured/i);
	});
});
