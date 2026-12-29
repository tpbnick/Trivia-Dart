import {
	AlertCircle,
	ArrowRight,
	Check,
	CircleHelp,
	Flame,
	RotateCcw,
	Settings as SettingsIcon,
	Trophy,
	X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Toaster } from "sonner";
import { isDarkTheme } from "../constants/settings";
import { useSettings } from "../hooks/useSettings";
import { useTrivia } from "../hooks/useTrivia";
import type { QuestionDifficulty, TriviaSourceId } from "../types/trivia";
import AboutDialog from "./AboutDialog";
import SettingsDialog from "./SettingsDialog";
import SelectField from "./ui/SelectField";

function getDifficultyBadgeClass(difficulty: QuestionDifficulty): string {
	switch (difficulty) {
		case "easy":
			return "badge-success";
		case "medium":
			return "badge-warning";
		case "hard":
			return "badge-error";
	}
}

const Trivia = () => {
	const {
		availableSources,
		categories,
		selectedSource,
		selectedCategory,
		question,
		selectedOption,
		hasAnswered,
		loading,
		error,
		hasRequestedQuestion,
		score,
		fetchNextQuestion,
		handleSourceChange,
		handleCategoryChange,
		selectOption,
		resetScore,
	} = useTrivia();

	const { settings, setTheme, setFont, stepFontSize, resetSettings } = useSettings();
	const [aboutOpen, setAboutOpen] = useState(false);
	const [settingsOpen, setSettingsOpen] = useState(false);

	const totalAnswered = score.correct + score.incorrect;
	const toastTheme = isDarkTheme(settings.theme) ? "dark" : "light";

	const sourceOptions = useMemo(
		() => availableSources.map((source) => ({ value: source, label: source })),
		[availableSources],
	);
	const categoryOptions = useMemo(
		() => Object.keys(categories).map((category) => ({ value: category, label: category })),
		[categories],
	);

	useEffect(() => {
		const handleKeyDown = (event: KeyboardEvent) => {
			if (aboutOpen || settingsOpen || event.metaKey || event.ctrlKey || event.altKey) {
				return;
			}

			const target = event.target as HTMLElement | null;
			const tagName = target?.tagName;
			if (tagName === "INPUT" || tagName === "TEXTAREA" || tagName === "SELECT") {
				return;
			}

			if (question && !hasAnswered && !loading) {
				const num = Number.parseInt(event.key, 10);
				if (num >= 1 && num <= question.options.length) {
					const option = question.options[num - 1];
					if (option !== undefined) {
						event.preventDefault();
						selectOption(option);
						return;
					}
				}
			}

			if (loading) {
				return;
			}

			if (event.key === "n" || event.key === "N") {
				event.preventDefault();
				fetchNextQuestion();
			} else if (
				event.key === "Enter" &&
				(hasAnswered || !question) &&
				(tagName !== "BUTTON" || Boolean(target?.closest("[data-answer-option]")))
			) {
				event.preventDefault();
				fetchNextQuestion();
			}
		};

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [aboutOpen, settingsOpen, question, hasAnswered, loading, selectOption, fetchNextQuestion]);

	const ctaLabel = loading ? "Loading..." : hasRequestedQuestion ? "Next Question" : "Get Question";

	return (
		<main className="min-h-dvh flex flex-col items-center px-4 pt-6 pb-24">
			<header className="flex flex-col items-center gap-3 w-full max-w-2xl">
				<h1 className="text-5xl font-mono font-bold tracking-tight select-none">Trivia🎯</h1>

				<div className="min-h-9 flex items-center justify-center">
					{totalAnswered > 0 && (
						<section
							className="flex flex-wrap items-center justify-center gap-3 text-sm bg-base-200/80 border border-base-300 rounded-full px-4 py-1.5"
							aria-label="Session score"
						>
							<span className="font-medium tabular-nums">
								Score:{" "}
								<strong>
									{score.correct}/{totalAnswered}
								</strong>
							</span>
							<span className="opacity-35" aria-hidden="true">
								•
							</span>
							<span className="inline-flex items-center gap-1 tabular-nums">
								<Flame
									className={`size-4 ${score.streak > 0 ? "text-warning" : "opacity-45"}`}
									aria-hidden="true"
								/>
								Streak: <strong>{score.streak}</strong>
							</span>
							{score.bestStreak > 1 && (
								<>
									<span className="opacity-35" aria-hidden="true">
										•
									</span>
									<span className="inline-flex items-center gap-1 tabular-nums">
										<Trophy className="size-4 text-accent" aria-hidden="true" />
										Best: <strong>{score.bestStreak}</strong>
									</span>
								</>
							)}
							<button
								type="button"
								onClick={resetScore}
								className="btn btn-ghost btn-xs btn-circle"
								aria-label="Reset score"
								title="Reset score"
							>
								<RotateCcw className="size-3.5" aria-hidden="true" />
							</button>
						</section>
					)}
				</div>
			</header>

			<section
				aria-label="Trivia filters"
				className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-6 w-full max-w-2xl"
			>
				<SelectField
					id="source-select"
					label="Source"
					value={selectedSource}
					options={sourceOptions}
					onChange={(value) => handleSourceChange(value as TriviaSourceId)}
				/>

				<SelectField
					id="category-select"
					label="Category"
					value={selectedCategory}
					options={categoryOptions}
					onChange={handleCategoryChange}
				/>
			</section>

			{error && !loading && (
				<div
					role="alert"
					className="alert alert-error alert-soft border border-error/30 w-full max-w-2xl mb-4"
				>
					<AlertCircle className="size-5 shrink-0" aria-hidden="true" />
					<span className="text-sm">{error}</span>
					<button
						type="button"
						className="btn btn-sm btn-error btn-outline"
						onClick={fetchNextQuestion}
					>
						Retry
					</button>
				</div>
			)}

			{loading && (
				<output
					className="card bg-base-200/70 border border-base-300 shadow-sm w-full max-w-2xl mb-6 block"
					aria-busy="true"
					aria-label="Loading trivia question"
				>
					<div className="card-body gap-5">
						<div className="flex gap-2">
							<div className="skeleton h-5 w-28" />
							<div className="skeleton h-5 w-16" />
						</div>
						<div className="space-y-2 py-2">
							<div className="skeleton h-6 w-full" />
							<div className="skeleton h-6 w-3/4 mx-auto" />
						</div>
						<div className="grid grid-cols-1 gap-2.5">
							<div className="skeleton h-12 w-full" />
							<div className="skeleton h-12 w-full" />
							<div className="skeleton h-12 w-full" />
							<div className="skeleton h-12 w-full" />
						</div>
					</div>
				</output>
			)}

			{!loading && question && (
				<section
					aria-label="Current trivia question"
					className="card bg-base-200/70 border border-base-300 shadow-sm w-full max-w-2xl mb-6"
				>
					<div className="card-body gap-5">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<div className="flex flex-wrap items-center gap-2">
								<span className="badge badge-outline badge-sm">{question.category}</span>
								{question.difficulty && (
									<span
										className={`badge badge-sm capitalize ${getDifficultyBadgeClass(question.difficulty)}`}
									>
										{question.difficulty}
									</span>
								)}
							</div>
							<span className="text-xs text-base-content/60">{question.source}</span>
						</div>

						<p className="text-xl font-medium text-center leading-relaxed py-2 text-base-content">
							{question.question}
						</p>

						<div className="grid grid-cols-1 gap-2.5">
							{question.options.map((option, index) => {
								const isCorrect = option === question.correctAnswer;
								const isSelected = option === selectedOption;

								let buttonVariant =
									"bg-base-100 border border-base-content/18 text-base-content hover:border-primary hover:bg-primary/10";
								if (hasAnswered) {
									if (isCorrect) {
										buttonVariant = "btn-success";
									} else if (isSelected) {
										buttonVariant = "btn-error";
									} else {
										buttonVariant =
											"bg-base-100/50 border border-base-content/10 text-base-content/60 shadow-none";
									}
								}

								return (
									<button
										key={`${question.id}-${option}`}
										type="button"
										data-answer-option=""
										className={`btn h-auto min-h-12 py-3 px-4 w-full justify-between text-left font-medium ${buttonVariant} ${hasAnswered ? "pointer-events-none" : ""}`}
										onClick={() => selectOption(option)}
										aria-pressed={isSelected}
										tabIndex={hasAnswered ? -1 : 0}
									>
										<span className="flex items-center gap-3 min-w-0">
											<span
												className="kbd kbd-xs hidden sm:inline-flex shrink-0 bg-base-content/10 text-current border-current/20"
												aria-hidden="true"
											>
												{index + 1}
											</span>
											<span className="whitespace-normal break-words">{option}</span>
										</span>
										{hasAnswered && isCorrect && (
											<Check className="size-5 shrink-0" aria-hidden="true" />
										)}
										{hasAnswered && isSelected && !isCorrect && (
											<X className="size-5 shrink-0" aria-hidden="true" />
										)}
									</button>
								);
							})}
						</div>
					</div>
				</section>
			)}

			<div className="flex flex-col items-center gap-3 mt-1">
				<button
					type="button"
					className="btn btn-primary btn-wide gap-2"
					onClick={fetchNextQuestion}
					disabled={loading}
				>
					{loading && <span className="loading loading-spinner loading-sm" aria-hidden="true" />}
					<span>{ctaLabel}</span>
					{!loading && <ArrowRight className="size-4" aria-hidden="true" />}
				</button>
				{!hasRequestedQuestion && (
					<p className="hidden sm:block text-xs text-base-content/55">
						Shortcuts: <kbd className="kbd kbd-xs">1</kbd>–<kbd className="kbd kbd-xs">4</kbd> to
						answer · <kbd className="kbd kbd-xs">N</kbd> or <kbd className="kbd kbd-xs">Enter</kbd>{" "}
						for next
					</p>
				)}
			</div>

			<div className="fixed bottom-4 right-4 flex items-center gap-2">
				<button
					type="button"
					onClick={() => setAboutOpen(true)}
					className="btn btn-circle btn-ghost bg-base-200/90 border border-base-300 backdrop-blur-sm shadow-sm hover:border-primary/50"
					aria-label="About TriviaDart"
					title="About"
				>
					<CircleHelp className="size-5" aria-hidden="true" />
				</button>
				<button
					type="button"
					onClick={() => setSettingsOpen(true)}
					className="btn btn-circle btn-ghost bg-base-200/90 border border-base-300 backdrop-blur-sm shadow-sm hover:border-primary/50"
					aria-label="Open settings"
					title="Settings"
				>
					<SettingsIcon className="size-5" aria-hidden="true" />
				</button>
			</div>

			<AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
			<SettingsDialog
				open={settingsOpen}
				onClose={() => setSettingsOpen(false)}
				settings={settings}
				onThemeChange={setTheme}
				onFontChange={setFont}
				onStepFontSize={stepFontSize}
				onResetSettings={resetSettings}
			/>
			<Toaster
				position="bottom-center"
				theme={toastTheme}
				richColors
				visibleToasts={2}
				duration={2000}
			/>
		</main>
	);
};

export default Trivia;
