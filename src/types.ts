export type Difficulty = 'senior' | 'staff';

export interface Category {
  id: string;
  name: string;
  shortName: string;
  description: string;
}

export interface ReadMoreLink {
  title: string;
  url: string;
}

export interface Question {
  id: string;
  category: string;
  difficulty: Difficulty;
  question: string;
  code?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
  readMore: ReadMoreLink;
  tags: string[];
}

export interface QuestionBank {
  version: string;
  categories: Category[];
  questions: Question[];
}

export type CategorySelection = 'random' | string;

export interface QuizConfig {
  category: CategorySelection;
  count: number;
  shuffleOptions: boolean;
}

export interface PreparedQuestion extends Question {
  /** Maps shuffled option display index -> original option index */
  optionOrder: number[];
  /** Correct index after optional option shuffling */
  displayCorrectIndex: number;
  displayOptions: string[];
}

export interface AnswerRecord {
  questionId: string;
  selectedDisplayIndex: number;
  isCorrect: boolean;
  timeMs: number;
}
