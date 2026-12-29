export type TriviaSourceId = "TriviaDart" | "The Trivia API" | "Open Trivia DB";

export type QuestionDifficulty = "easy" | "medium" | "hard";

export type TriviaCategoryMap = Record<string, string | number>;

export interface NormalizedQuestion {
	id: string;
	question: string;
	correctAnswer: string;
	options: string[];
	category: string;
	difficulty?: QuestionDifficulty;
	source: TriviaSourceId;
}

export interface OpenTdbQuestion {
	type: string;
	difficulty: string;
	category: string;
	question: string;
	correct_answer: string;
	incorrect_answers: string[];
}

export interface OpenTdbResponse {
	response_code: number;
	results: OpenTdbQuestion[];
}

export interface OpenTdbTokenResponse {
	response_code: number;
	response_message?: string;
	token?: string;
}

export interface TriviaApiV2Question {
	id: string;
	category: string;
	difficulty?: string;
	question: {
		text: string;
	};
	correctAnswer: string;
	incorrectAnswers: string[];
	type?: string;
}

export interface TriviaDartRow {
	id?: number | string;
	category?: string;
	question: string;
	answer: string;
	incorrect_answers: string[];
}

export interface ScoreState {
	correct: number;
	incorrect: number;
	streak: number;
	bestStreak: number;
}
