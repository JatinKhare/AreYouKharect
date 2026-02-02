import Database from 'better-sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdirSync, existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const dataDir = join(__dirname, '../../data');
if (!existsSync(dataDir)) {
  mkdirSync(dataDir, { recursive: true });
}

const dbPath = join(dataDir, 'quizhost.db');
export const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

// Run migrations
export function runMigrations() {
  // Create tables with IF NOT EXISTS
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      difficulty INTEGER NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('mcq', 'short')),
      promptText TEXT NOT NULL,
      imagePath TEXT,
      hint1 TEXT,
      hint2 TEXT,
      correctAnswer TEXT,
      answerText TEXT,
      answerImagePath TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL,
      timesUsed INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS question_categories (
      id TEXT PRIMARY KEY,
      questionId TEXT NOT NULL,
      category TEXT NOT NULL,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (questionId) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS question_options (
      id TEXT PRIMARY KEY,
      questionId TEXT NOT NULL,
      label TEXT NOT NULL,
      text TEXT NOT NULL,
      sortOrder INTEGER NOT NULL,
      FOREIGN KEY (questionId) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      mode TEXT NOT NULL CHECK(mode IN ('individual', 'team')),
      archived INTEGER DEFAULT 0,
      createdAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session_players (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      name TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY (sessionId) REFERENCES sessions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS session_questions (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      questionId TEXT NOT NULL,
      askedAt INTEGER,
      notes TEXT,
      sortOrder INTEGER NOT NULL DEFAULT 0,
      FOREIGN KEY (sessionId) REFERENCES sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (questionId) REFERENCES questions(id)
    );

    CREATE TABLE IF NOT EXISTS score_events (
      id TEXT PRIMARY KEY,
      sessionId TEXT NOT NULL,
      playerId TEXT NOT NULL,
      questionId TEXT,
      delta INTEGER NOT NULL,
      reason TEXT,
      createdAt INTEGER NOT NULL,
      FOREIGN KEY (sessionId) REFERENCES sessions(id) ON DELETE CASCADE,
      FOREIGN KEY (playerId) REFERENCES session_players(id) ON DELETE CASCADE,
      FOREIGN KEY (questionId) REFERENCES questions(id)
    );

    CREATE INDEX IF NOT EXISTS idx_questions_category ON questions(category);
    CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
    CREATE INDEX IF NOT EXISTS idx_questions_type ON questions(type);
    CREATE INDEX IF NOT EXISTS idx_question_categories_questionId ON question_categories(questionId);
    CREATE INDEX IF NOT EXISTS idx_question_categories_category ON question_categories(category);
    CREATE INDEX IF NOT EXISTS idx_question_options_questionId ON question_options(questionId);
    CREATE INDEX IF NOT EXISTS idx_session_players_sessionId ON session_players(sessionId);
    CREATE INDEX IF NOT EXISTS idx_session_questions_sessionId ON session_questions(sessionId);
    CREATE INDEX IF NOT EXISTS idx_score_events_sessionId ON score_events(sessionId);
    CREATE INDEX IF NOT EXISTS idx_score_events_playerId ON score_events(playerId);
  `);

  // Add columns to existing tables if they don't exist (for backward compatibility)
  try {
    // Check if answerText column exists in questions
    const questionColumns = db.prepare("PRAGMA table_info(questions)").all() as any[];
    const hasAnswerText = questionColumns.some((col: any) => col.name === 'answerText');
    const hasAnswerImagePath = questionColumns.some((col: any) => col.name === 'answerImagePath');
    const hasSecondaryCategory = questionColumns.some((col: any) => col.name === 'secondaryCategory');
    
    if (!hasAnswerText) {
      db.exec('ALTER TABLE questions ADD COLUMN answerText TEXT');
      console.log('Added answerText column to questions table');
    }
    
    if (!hasAnswerImagePath) {
      db.exec('ALTER TABLE questions ADD COLUMN answerImagePath TEXT');
      console.log('Added answerImagePath column to questions table');
    }

    if (!hasSecondaryCategory) {
      db.exec('ALTER TABLE questions ADD COLUMN secondaryCategory TEXT');
      console.log('Added secondaryCategory column to questions table');
    }

    // Check if archived column exists in sessions
    const sessionColumns = db.prepare("PRAGMA table_info(sessions)").all() as any[];
    const hasArchived = sessionColumns.some((col: any) => col.name === 'archived');
    
    if (!hasArchived) {
      db.exec('ALTER TABLE sessions ADD COLUMN archived INTEGER DEFAULT 0');
      console.log('Added archived column to sessions table');
    }
  } catch (err) {
    console.error('Migration error:', err);
  }

  console.log('Database migrations completed');
}
