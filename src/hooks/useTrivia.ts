import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { getAvailableSources, getCategoriesForSource } from "../constants/trivia";
import { isTriviaDartEnabled } from "../lib/supabase";
import { type TriviaService, triviaService } from "../services/triviaApi";
import type { NormalizedQuestion, ScoreState, TriviaSourceId } from "../types/trivia";
import { handleTriviaError, isAbortError } from "../utils/trivia";

const ANSWER_TOAST_ID = "trivia-answer";

const INITIAL_SCORE: ScoreState = {
	correct: 0,
	incorrect: 0,
	streak: 0,
	bestStreak: 0,
};

export function useTrivia(service: TriviaService = triviaService) {
	const availableSources = useMemo(() => getAvailableSources(isTriviaDartEnabled()), []);
	const [selectedSource, setSelectedSource] = useState<TriviaSourceId>(
		() => availableSources[0] ?? "The Trivia API",
	);
	const [selectedCategory, setSelectedCategory] = useState<string>("Any");
	const [question, setQuestion] = useState<NormalizedQuestion | null>(null);
	const [selectedOption, setSelectedOption] = useState<string | null>(null);
	const [loading, setLoading] = useState<boolean>(false);
	const [error, setError] = useState<string | null>(null);
	const [hasRequestedQuestion, setHasRequestedQuestion] = useState<boolean>(false);
	const [score, setScore] = useState<ScoreState>(INITIAL_SCORE);

	const abortControllerRef = useRef<AbortController | null>(null);
	const shouldRefetchOnFilterChangeRef = useRef(false);
	shouldRefetchOnFilterChangeRef.current = question !== null || loading;

	const categories = useMemo(() => getCategoriesForSource(selectedSource), [selectedSource]);

	const fetchQuestion = useCallback(
		async (source: TriviaSourceId, category: string) => {
			abortControllerRef.current?.abort();
			const controller = new AbortController();
			abortControllerRef.current = controller;

			toast.dismiss(ANSWER_TOAST_ID);
			setHasRequestedQuestion(true);
			setLoading(true);
			setError(null);

			try {
				const nextQuestion = await service.getNextQuestion(source, category, controller.signal);
				if (controller.signal.aborted) {
					return;
				}
				setQuestion(nextQuestion);
				setSelectedOption(null);
			} catch (err: unknown) {
				if (isAbortError(err) || controller.signal.aborted) {
					return;
				}
				setError(handleTriviaError(err));
			} finally {
				if (!controller.signal.aborted) {
					setLoading(false);
				}
			}
		},
		[service],
	);

	useEffect(() => {
		return () => {
			abortControllerRef.current?.abort();
		};
	}, []);

	const fetchNextQuestion = useCallback(() => {
		void fetchQuestion(selectedSource, selectedCategory);
	}, [fetchQuestion, selectedSource, selectedCategory]);

	const handleSourceChange = useCallback(
		(nextSource: TriviaSourceId) => {
			toast.dismiss(ANSWER_TOAST_ID);
			setSelectedSource(nextSource);
			setSelectedCategory("Any");
			setError(null);
			if (shouldRefetchOnFilterChangeRef.current) {
				void fetchQuestion(nextSource, "Any");
			} else {
				abortControllerRef.current?.abort();
			}
		},
		[fetchQuestion],
	);

	const handleCategoryChange = useCallback(
		(nextCategory: string) => {
			toast.dismiss(ANSWER_TOAST_ID);
			setSelectedCategory(nextCategory);
			setError(null);
			if (shouldRefetchOnFilterChangeRef.current) {
				void fetchQuestion(selectedSource, nextCategory);
			} else {
				abortControllerRef.current?.abort();
			}
		},
		[fetchQuestion, selectedSource],
	);

	const selectOption = useCallback(
		(option: string) => {
			if (!question || selectedOption !== null) {
				return;
			}
			setSelectedOption(option);
			const isCorrect = option === question.correctAnswer;
			setScore((prev) => {
				if (isCorrect) {
					const nextStreak = prev.streak + 1;
					return {
						correct: prev.correct + 1,
						incorrect: prev.incorrect,
						streak: nextStreak,
						bestStreak: Math.max(prev.bestStreak, nextStreak),
					};
				}
				return {
					correct: prev.correct,
					incorrect: prev.incorrect + 1,
					streak: 0,
					bestStreak: prev.bestStreak,
				};
			});

			if (isCorrect) {
				toast.success("Correct!", {
					id: ANSWER_TOAST_ID,
					duration: 1800,
				});
			} else {
				toast.error(`Incorrect! Answer: ${question.correctAnswer}`, {
					id: ANSWER_TOAST_ID,
					duration: 2400,
				});
			}
		},
		[question, selectedOption],
	);

	const resetScore = useCallback(() => {
		setScore(INITIAL_SCORE);
	}, []);

	return {
		availableSources,
		categories,
		selectedSource,
		selectedCategory,
		question,
		selectedOption,
		hasAnswered: selectedOption !== null,
		loading,
		error,
		hasRequestedQuestion,
		score,
		fetchNextQuestion,
		handleSourceChange,
		handleCategoryChange,
		selectOption,
		resetScore,
	};
}
