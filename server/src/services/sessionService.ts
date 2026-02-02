import { db } from '../db/index.js';
import { Session, SessionPlayer, SessionQuestion, ScoreEvent, PlayerWithScore, ScoreEventWithDetails } from '../types.js';
import { nanoid } from 'nanoid';

export class SessionService {
  static getAll(): Session[] {
    return db.prepare('SELECT * FROM sessions WHERE archived = 0 ORDER BY createdAt DESC').all() as Session[];
  }

  static getAllArchived(): Session[] {
    return db.prepare('SELECT * FROM sessions WHERE archived = 1 ORDER BY createdAt DESC').all() as Session[];
  }

  static getById(id: string): Session | null {
    return db.prepare('SELECT * FROM sessions WHERE id = ?').get(id) as Session | undefined || null;
  }

  static delete(id: string): boolean {
    const result = db.prepare('DELETE FROM sessions WHERE id = ?').run(id);
    return result.changes > 0;
  }

  static create(data: { title: string; mode: 'individual' | 'team'; players: string[]; selectedQuestions?: string[] }): Session {
    const id = nanoid();
    const now = Date.now();

    db.prepare('INSERT INTO sessions (id, title, mode, archived, createdAt) VALUES (?, ?, ?, 0, ?)').run(id, data.title, data.mode, now);

    // Add players
    const insertPlayer = db.prepare('INSERT INTO session_players (id, sessionId, name, createdAt) VALUES (?, ?, ?, ?)');
    for (const playerName of data.players) {
      insertPlayer.run(nanoid(), id, playerName, now);
    }

    // Add pre-selected questions
    if (data.selectedQuestions && data.selectedQuestions.length > 0) {
      const insertQuestion = db.prepare('INSERT INTO session_questions (id, sessionId, questionId, askedAt, notes, sortOrder) VALUES (?, ?, ?, ?, ?, ?)');
      data.selectedQuestions.forEach((questionId, index) => {
        insertQuestion.run(nanoid(), id, questionId, null, null, index);
      });
    }

    return this.getById(id)!;
  }

  static getPlayers(sessionId: string): SessionPlayer[] {
    return db.prepare('SELECT * FROM session_players WHERE sessionId = ? ORDER BY createdAt').all(sessionId) as SessionPlayer[];
  }

  static getScoreboard(sessionId: string): PlayerWithScore[] {
    const players = this.getPlayers(sessionId);
    
    const scores = db.prepare(`
      SELECT playerId, SUM(delta) as score
      FROM score_events
      WHERE sessionId = ?
      GROUP BY playerId
    `).all(sessionId) as { playerId: string; score: number }[];

    const scoreMap = new Map(scores.map(s => [s.playerId, s.score]));

    return players.map(p => ({
      ...p,
      score: scoreMap.get(p.id) || 0,
    }));
  }

  static addScoreEvent(data: { sessionId: string; playerId: string; delta: number; reason?: string; questionId?: string }): ScoreEvent {
    const id = nanoid();
    const now = Date.now();

    db.prepare(`
      INSERT INTO score_events (id, sessionId, playerId, questionId, delta, reason, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(id, data.sessionId, data.playerId, data.questionId || null, data.delta, data.reason || null, now);

    return db.prepare('SELECT * FROM score_events WHERE id = ?').get(id) as ScoreEvent;
  }

  static getEvents(sessionId: string, limit: number = 50): ScoreEventWithDetails[] {
    return db.prepare(`
      SELECT 
        e.*,
        p.name as playerName,
        q.promptText as questionPrompt
      FROM score_events e
      JOIN session_players p ON e.playerId = p.id
      LEFT JOIN questions q ON e.questionId = q.id
      WHERE e.sessionId = ?
      ORDER BY e.createdAt DESC
      LIMIT ?
    `).all(sessionId, limit) as ScoreEventWithDetails[];
  }

  static undoLastEvent(sessionId: string): boolean {
    const lastEvent = db.prepare('SELECT id FROM score_events WHERE sessionId = ? ORDER BY createdAt DESC LIMIT 1').get(sessionId) as { id: string } | undefined;
    
    if (!lastEvent) return false;

    db.prepare('DELETE FROM score_events WHERE id = ?').run(lastEvent.id);
    return true;
  }

  static selectQuestion(sessionId: string, questionId: string): void {
    // Just a marker for future use; could store "current question" state here
    // For now we'll just increment usage count
    db.prepare('UPDATE questions SET timesUsed = timesUsed + 1 WHERE id = ?').run(questionId);
  }

  static markQuestionAsked(data: { sessionId: string; questionId: string; notes?: string }): SessionQuestion {
    // Check if this question is already in session_questions
    const existing = db.prepare('SELECT * FROM session_questions WHERE sessionId = ? AND questionId = ?').get(data.sessionId, data.questionId) as SessionQuestion | undefined;
    
    const now = Date.now();

    if (existing) {
      // Update existing record
      db.prepare('UPDATE session_questions SET askedAt = ?, notes = ? WHERE id = ?').run(now, data.notes || null, existing.id);
      return db.prepare('SELECT * FROM session_questions WHERE id = ?').get(existing.id) as SessionQuestion;
    } else {
      // Insert new record
      const id = nanoid();
      const maxOrder = db.prepare('SELECT MAX(sortOrder) as maxOrder FROM session_questions WHERE sessionId = ?').get(data.sessionId) as { maxOrder: number | null } | undefined;
      const sortOrder = (maxOrder?.maxOrder ?? -1) + 1;

      db.prepare(`
        INSERT INTO session_questions (id, sessionId, questionId, askedAt, notes, sortOrder)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(id, data.sessionId, data.questionId, now, data.notes || null, sortOrder);

      db.prepare('UPDATE questions SET timesUsed = timesUsed + 1 WHERE id = ?').run(data.questionId);

      return db.prepare('SELECT * FROM session_questions WHERE id = ?').get(id) as SessionQuestion;
    }
  }

  static unmarkQuestionAsked(sessionId: string, questionId: string): boolean {
    const result = db.prepare(`
      UPDATE session_questions 
      SET askedAt = NULL, notes = NULL
      WHERE sessionId = ? AND questionId = ?
    `).run(sessionId, questionId);

    // Decrement timesUsed on the question
    if (result.changes > 0) {
      db.prepare('UPDATE questions SET timesUsed = CASE WHEN timesUsed > 0 THEN timesUsed - 1 ELSE 0 END WHERE id = ?').run(questionId);
    }

    return result.changes > 0;
  }

  static getSessionQuestions(sessionId: string): SessionQuestion[] {
    return db.prepare('SELECT * FROM session_questions WHERE sessionId = ? ORDER BY sortOrder').all(sessionId) as SessionQuestion[];
  }

  static getSessionQuestionsWithDetails(sessionId: string) {
    const sessionQuestions = this.getSessionQuestions(sessionId);
    const questionIds = sessionQuestions.map(sq => sq.questionId);
    
    if (questionIds.length === 0) return [];

    const placeholders = questionIds.map(() => '?').join(',');
    const questions = db.prepare(`SELECT * FROM questions WHERE id IN (${placeholders})`).all(...questionIds) as any[];
    
    // Get options for all questions
    const allOptions = db.prepare(`SELECT * FROM question_options WHERE questionId IN (${placeholders}) ORDER BY sortOrder`).all(...questionIds) as any[];
    
    const questionMap = new Map();
    questions.forEach(q => {
      questionMap.set(q.id, { ...q, options: [] });
    });
    
    allOptions.forEach(opt => {
      if (questionMap.has(opt.questionId)) {
        questionMap.get(opt.questionId).options.push(opt);
      }
    });

    return sessionQuestions.map(sq => ({
      ...sq,
      question: questionMap.get(sq.questionId) || null,
    }));
  }

  static getSessionWithDetails(sessionId: string) {
    const session = this.getById(sessionId);
    if (!session) return null;

    const players = this.getPlayers(sessionId);
    const scoreboard = this.getScoreboard(sessionId);
    const recentEvents = this.getEvents(sessionId, 20);
    const selectedQuestions = this.getSessionQuestionsWithDetails(sessionId);

    return {
      session,
      players,
      scoreboard,
      recentEvents,
      selectedQuestions,
    };
  }

  static archiveSession(sessionId: string): boolean {
    const result = db.prepare('UPDATE sessions SET archived = 1 WHERE id = ?').run(sessionId);
    return result.changes > 0;
  }

  static unarchiveSession(sessionId: string): boolean {
    const result = db.prepare('UPDATE sessions SET archived = 0 WHERE id = ?').run(sessionId);
    return result.changes > 0;
  }

  static duplicateSession(sessionId: string, newTitle: string, newPlayers: string[]): Session | null {
    const original = this.getById(sessionId);
    if (!original) return null;

    const newId = nanoid();
    const now = Date.now();

    // Create new session
    db.prepare('INSERT INTO sessions (id, title, mode, archived, createdAt) VALUES (?, ?, ?, 0, ?)').run(
      newId, 
      newTitle, 
      original.mode, 
      now
    );

    // Add new players
    const insertPlayer = db.prepare('INSERT INTO session_players (id, sessionId, name, createdAt) VALUES (?, ?, ?, ?)');
    for (const playerName of newPlayers) {
      insertPlayer.run(nanoid(), newId, playerName, now);
    }

    // Copy questions (without askedAt and notes)
    const originalQuestions = this.getSessionQuestions(sessionId);
    const insertQuestion = db.prepare('INSERT INTO session_questions (id, sessionId, questionId, askedAt, notes, sortOrder) VALUES (?, ?, ?, ?, ?, ?)');
    for (const sq of originalQuestions) {
      insertQuestion.run(nanoid(), newId, sq.questionId, null, null, sq.sortOrder);
    }

    return this.getById(newId);
  }

  static addQuestionToSession(sessionId: string, questionId: string): boolean {
    const existingQuestions = this.getSessionQuestions(sessionId);
    const maxSortOrder = existingQuestions.length > 0 
      ? Math.max(...existingQuestions.map(q => q.sortOrder))
      : -1;

    const id = nanoid();
    const result = db.prepare('INSERT INTO session_questions (id, sessionId, questionId, askedAt, notes, sortOrder) VALUES (?, ?, ?, ?, ?, ?)').run(
      id,
      sessionId,
      questionId,
      null,
      null,
      maxSortOrder + 1
    );

    return result.changes > 0;
  }

  static removeQuestionFromSession(sessionQuestionId: string): boolean {
    const result = db.prepare('DELETE FROM session_questions WHERE id = ?').run(sessionQuestionId);
    return result.changes > 0;
  }

  static updateSessionQuestionOrder(sessionId: string, questionOrders: { id: string; sortOrder: number }[]): boolean {
    const updateStmt = db.prepare('UPDATE session_questions SET sortOrder = ? WHERE id = ? AND sessionId = ?');
    
    for (const { id, sortOrder } of questionOrders) {
      updateStmt.run(sortOrder, id, sessionId);
    }

    return true;
  }
}
