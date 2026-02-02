export interface Question {
  id: string;
  category: string;
  secondaryCategory?: string | null;
  difficulty: number;
  type: 'mcq' | 'short';
  promptText: string;
  imagePath?: string | null;
  hint1?: string | null;
  hint2?: string | null;
  correctAnswer?: string | null;
  answerText?: string | null;
  answerImagePath?: string | null;
  createdAt: number;
  updatedAt: number;
  timesUsed: number;
}

export interface QuestionCategory {
  id: string;
  questionId: string;
  category: string;
  sortOrder: number;
}

export interface QuestionOption {
  id: string;
  questionId: string;
  label: string;
  text: string;
  sortOrder: number;
}

export interface Session {
  id: string;
  title: string;
  mode: 'individual' | 'team';
  archived: number;
  createdAt: number;
}

export interface SessionPlayer {
  id: string;
  sessionId: string;
  name: string;
  createdAt: number;
}

export interface SessionQuestion {
  id: string;
  sessionId: string;
  questionId: string;
  askedAt?: number | null;
  notes?: string | null;
  sortOrder: number;
}

export interface ScoreEvent {
  id: string;
  sessionId: string;
  playerId: string;
  questionId?: string | null;
  delta: number;
  reason?: string | null;
  createdAt: number;
}

export interface QuestionWithOptions extends Question {
  options?: QuestionOption[];
  categories?: string[];
  notesCount?: number;
}

export interface PlayerWithScore extends SessionPlayer {
  score: number;
}

export interface ScoreEventWithDetails extends ScoreEvent {
  playerName: string;
  questionPrompt?: string | null;
}

export interface SessionQuestionWithDetails extends SessionQuestion {
  question: QuestionWithOptions;
}
