import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { triviaService } from "../services/triviaApi";
import Trivia from "./Trivia";

describe("Trivia component", () => {
	afterEach(() => {
		vi.restoreAllMocks();
		triviaService.resetSession();
	});

	it("loads a question, tracks score/streak, and supports keyboard shortcuts", async () => {
		const user = userEvent.setup();
		const spy = vi.spyOn(triviaService, "getNextQuestion").mockResolvedValueOnce({
			id: "q-1",
			question: "What is the capital of France?",
			correctAnswer: "Paris",
			options: ["Paris", "Lyon", "Marseille", "Nice"],
			category: "Geography",
			difficulty: "easy",
			source: "The Trivia API",
		});

		render(<Trivia />);

		expect(screen.getByRole("heading", { name: /Trivia/i })).toBeInTheDocument();
		await user.click(screen.getByRole("button", { name: /Get Question/i }));

		expect(await screen.findByText("What is the capital of France?")).toBeInTheDocument();
		const questionCard = screen.getByRole("region", { name: /Current trivia question/i });
		expect(within(questionCard).getByText("Geography")).toBeInTheDocument();
		expect(within(questionCard).getByText("easy")).toBeInTheDocument();

		// Answer via keyboard shortcut "1" -> "Paris"
		await user.keyboard("1");

		await waitFor(() => {
			expect(screen.getByLabelText("Session score")).toHaveTextContent("Score: 1/1");
			expect(screen.getByLabelText("Session score")).toHaveTextContent("Streak: 1");
		});

		// Reset score
		await user.click(screen.getByRole("button", { name: /Reset score/i }));
		expect(screen.queryByLabelText("Session score")).not.toBeInTheDocument();

		expect(spy).toHaveBeenCalledOnce();
	});

	it("prevents re-answering the previous question when the next fetch fails and clears errors on source switch", async () => {
		const user = userEvent.setup();
		vi.spyOn(triviaService, "getNextQuestion")
			.mockResolvedValueOnce({
				id: "q-1",
				question: "What is 2 + 2?",
				correctAnswer: "4",
				options: ["3", "4", "5", "6"],
				category: "General Knowledge",
				source: "The Trivia API",
			})
			.mockRejectedValueOnce(new Error("Network offline"));

		render(<Trivia />);

		await user.click(screen.getByRole("button", { name: /Get Question/i }));
		expect(await screen.findByText("What is 2 + 2?")).toBeInTheDocument();

		// Answer correctly -> score 1/1 and green success styling stays intact (no aria-disabled graying)
		const correctBtn = screen.getByRole("button", { name: /^4$/ });
		await user.click(correctBtn);
		expect(screen.getByLabelText("Session score")).toHaveTextContent("Score: 1/1");
		expect(correctBtn).toHaveClass("btn-success");
		expect(correctBtn).not.toHaveAttribute("aria-disabled", "true");

		// Trigger failing next question
		await user.click(screen.getByRole("button", { name: /Next Question/i }));
		expect(await screen.findByRole("alert")).toHaveTextContent("Network offline");

		// Previous question remains answered — pressing "2" must not award another point
		await user.keyboard("2");
		expect(screen.getByLabelText("Session score")).toHaveTextContent("Score: 1/1");
	});

	it("clears a stale error banner when switching source before any question is loaded", async () => {
		const user = userEvent.setup();
		vi.spyOn(triviaService, "getNextQuestion").mockRejectedValueOnce(new Error("Temporary outage"));

		render(<Trivia />);

		await user.click(screen.getByRole("button", { name: /Get Question/i }));
		expect(await screen.findByRole("alert")).toHaveTextContent("Temporary outage");

		await user.selectOptions(screen.getByLabelText("Source"), "Open Trivia DB");
		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
	});

	it("opens and closes About and Settings dialogs and lets users pick a theme swatch", async () => {
		const user = userEvent.setup();
		render(<Trivia />);

		await user.click(screen.getByRole("button", { name: /About TriviaDart/i }));
		expect(screen.getByRole("heading", { name: /About TriviaDart/i })).toBeVisible();
		await user.click(screen.getByRole("button", { name: /Close about dialog/i }));

		await user.click(screen.getByRole("button", { name: /Open settings/i }));
		expect(screen.getByRole("heading", { name: /Settings/i })).toBeVisible();

		const draculaSwatch = screen.getByRole("button", { name: /^Dracula$/i });
		await user.click(draculaSwatch);
		expect(draculaSwatch).toHaveAttribute("aria-pressed", "true");
		expect(document.documentElement.getAttribute("data-theme")).toBe("dracula");

		await user.click(screen.getByRole("button", { name: /Close settings/i }));
	});

	it("advances to the next question when pressing Enter right after clicking an answer", async () => {
		const user = userEvent.setup();
		vi.spyOn(triviaService, "getNextQuestion")
			.mockResolvedValueOnce({
				id: "q-1",
				question: "First question?",
				correctAnswer: "Alpha",
				options: ["Alpha", "Beta", "Gamma", "Delta"],
				category: "General Knowledge",
				source: "The Trivia API",
			})
			.mockResolvedValueOnce({
				id: "q-2",
				question: "Second question?",
				correctAnswer: "One",
				options: ["One", "Two", "Three", "Four"],
				category: "General Knowledge",
				source: "The Trivia API",
			});

		render(<Trivia />);

		await user.click(screen.getByRole("button", { name: /Get Question/i }));
		expect(await screen.findByText("First question?")).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: /^Alpha$/ }));
		await user.keyboard("{Enter}");

		expect(await screen.findByText("Second question?")).toBeInTheDocument();
	});

	it("cancels an in-flight first request when switching source mid-load", async () => {
		const user = userEvent.setup();
		let resolveFirst: ((value: unknown) => void) | undefined;
		let firstSignal: AbortSignal | undefined;

		vi.spyOn(triviaService, "getNextQuestion").mockImplementation((source, _category, signal) => {
			if (source === "The Trivia API") {
				firstSignal = signal;
				return new Promise((resolve) => {
					resolveFirst = resolve as (value: unknown) => void;
				});
			}
			return Promise.resolve({
				id: "otdb-1",
				question: "From Open Trivia DB",
				correctAnswer: "Yes",
				options: ["Yes", "No", "Maybe", "Never"],
				category: "General Knowledge",
				source: "Open Trivia DB",
			});
		});

		render(<Trivia />);

		// Start loading from The Trivia API
		await user.click(screen.getByRole("button", { name: /Get Question/i }));

		// Switch source BEFORE the first request resolves
		await user.selectOptions(screen.getByLabelText("Source"), "Open Trivia DB");
		expect(firstSignal?.aborted).toBe(true);

		// Even if the stale first promise resolves late, the new source's question wins
		resolveFirst?.({
			id: "tta-stale",
			question: "Stale Trivia API question",
			correctAnswer: "Old",
			options: ["Old", "B", "C", "D"],
			category: "Science",
			source: "The Trivia API",
		});

		expect(await screen.findByText("From Open Trivia DB")).toBeInTheDocument();
		expect(screen.queryByText("Stale Trivia API question")).not.toBeInTheDocument();
	});
});
