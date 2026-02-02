import { db } from '../db/index.js';
import { Question, QuestionOption, QuestionWithOptions } from '../types.js';
import { nanoid } from 'nanoid';

export class QuestionService {
  static getAll(filters: {
    search?: string;
    category?: string;
    difficulty?: string;
    type?: string;
    hasImage?: string;
    sort?: string;
  }): QuestionWithOptions[] {
    let query = 'SELECT * FROM questions WHERE 1=1';
    const params: any[] = [];

    if (filters.search) {
      query += ' AND (promptText LIKE ? OR category LIKE ?)';
      const searchPattern = `%${filters.search}%`;
      params.push(searchPattern, searchPattern);
    }

    if (filters.category) {
      query += ' AND category = ?';
      params.push(filters.category);
    }

    if (filters.difficulty) {
      query += ' AND difficulty = ?';
      params.push(parseInt(filters.difficulty));
    }

    if (filters.type) {
      query += ' AND type = ?';
      params.push(filters.type);
    }

    if (filters.hasImage === 'true') {
      query += ' AND imagePath IS NOT NULL';
    } else if (filters.hasImage === 'false') {
      query += ' AND imagePath IS NULL';
    }

    // Sorting
    switch (filters.sort) {
      case 'newest':
        query += ' ORDER BY createdAt DESC';
        break;
      case 'most_used':
        query += ' ORDER BY timesUsed DESC';
        break;
      case 'difficulty':
        query += ' ORDER BY difficulty ASC';
        break;
      default:
        query += ' ORDER BY createdAt DESC';
    }

    const questions = db.prepare(query).all(...params) as Question[];

    // Load options, categories, and note count for each question
    return questions.map((q) => ({
      ...q,
      options: this.getOptions(q.id),
      categories: this.getCategoriesForQuestion(q.id),
      notesCount: this.getNotesCount(q.id),
    }));
  }

  static getById(id: string): QuestionWithOptions | null {
    const question = db.prepare('SELECT * FROM questions WHERE id = ?').get(id) as Question | undefined;
    if (!question) return null;

    return {
      ...question,
      options: this.getOptions(id),
      categories: this.getCategoriesForQuestion(id),
    };
  }

  static getOptions(questionId: string): QuestionOption[] {
    return db
      .prepare('SELECT * FROM question_options WHERE questionId = ? ORDER BY sortOrder')
      .all(questionId) as QuestionOption[];
  }

  static getCategoriesForQuestion(questionId: string): string[] {
    const sql = `SELECT category FROM question_categories WHERE questionId = '${questionId}' ORDER BY sortOrder`;
    const rows = db.prepare(sql).all();
    return rows.map((row: any) => row.category);
  }

  static create(data: Omit<Question, 'id' | 'createdAt' | 'updatedAt' | 'timesUsed'> & { options?: Omit<QuestionOption, 'id' | 'questionId'>[]; categories?: string[] }): QuestionWithOptions {
    const id = nanoid();
    const now = Date.now();

    const insertQuestion = db.prepare(`
      INSERT INTO questions (id, category, secondaryCategory, difficulty, type, promptText, imagePath, hint1, hint2, correctAnswer, answerText, answerImagePath, createdAt, updatedAt, timesUsed)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `);

    insertQuestion.run(
      id,
      data.categories?.[0] || data.category,
      null,
      data.difficulty,
      data.type,
      data.promptText,
      data.imagePath || null,
      data.hint1 || null,
      data.hint2 || null,
      data.correctAnswer || null,
      data.answerText || null,
      data.answerImagePath || null,
      now,
      now
    );

    // Insert categories
    if (data.categories && data.categories.length > 0) {
      const insertCategory = db.prepare(`
        INSERT INTO question_categories (id, questionId, category, sortOrder)
        VALUES (?, ?, ?, ?)
      `);
      
      data.categories.forEach((cat, index) => {
        insertCategory.run(nanoid(), id, cat, index);
      });
    }

    // Insert options if MCQ
    if (data.options && data.options.length > 0) {
      const insertOption = db.prepare(`
        INSERT INTO question_options (id, questionId, label, text, sortOrder)
        VALUES (?, ?, ?, ?, ?)
      `);

      for (const option of data.options) {
        insertOption.run(nanoid(), id, option.label, option.text, option.sortOrder);
      }
    }

    return this.getById(id)!;
  }

  static update(id: string, data: Partial<Omit<Question, 'id' | 'createdAt' | 'updatedAt' | 'timesUsed'>> & { options?: Omit<QuestionOption, 'id' | 'questionId'>[]; categories?: string[] }): QuestionWithOptions | null {
    const existing = this.getById(id);
    if (!existing) return null;

    const now = Date.now();
    const updates: string[] = [];
    const params: any[] = [];

    if (data.category !== undefined) {
      updates.push('category = ?');
      params.push(data.category);
    }
    if (data.secondaryCategory !== undefined) {
      updates.push('secondaryCategory = ?');
      params.push(data.secondaryCategory || null);
    }
    if (data.difficulty !== undefined) {
      updates.push('difficulty = ?');
      params.push(data.difficulty);
    }
    if (data.type !== undefined) {
      updates.push('type = ?');
      params.push(data.type);
    }
    if (data.promptText !== undefined) {
      updates.push('promptText = ?');
      params.push(data.promptText);
    }
    if (data.imagePath !== undefined) {
      updates.push('imagePath = ?');
      params.push(data.imagePath || null);
    }
    if (data.hint1 !== undefined) {
      updates.push('hint1 = ?');
      params.push(data.hint1 || null);
    }
    if (data.hint2 !== undefined) {
      updates.push('hint2 = ?');
      params.push(data.hint2 || null);
    }
    if (data.correctAnswer !== undefined) {
      updates.push('correctAnswer = ?');
      params.push(data.correctAnswer || null);
    }
    if (data.answerText !== undefined) {
      updates.push('answerText = ?');
      params.push(data.answerText || null);
    }
    if (data.answerImagePath !== undefined) {
      updates.push('answerImagePath = ?');
      params.push(data.answerImagePath || null);
    }

    updates.push('updatedAt = ?');
    params.push(now);
    params.push(id);

    db.prepare(`UPDATE questions SET ${updates.join(', ')} WHERE id = ?`).run(...params);

    // Update categories if provided
    if (data.categories !== undefined) {
      db.prepare('DELETE FROM question_categories WHERE questionId = ?').run(id);

      if (data.categories.length > 0) {
        const insertCategory = db.prepare(`
          INSERT INTO question_categories (id, questionId, category, sortOrder)
          VALUES (?, ?, ?, ?)
        `);

        data.categories.forEach((cat, index) => {
          insertCategory.run(nanoid(), id, cat, index);
        });
      }
    }

    // Update options if provided
    if (data.options !== undefined) {
      db.prepare('DELETE FROM question_options WHERE questionId = ?').run(id);

      if (data.options.length > 0) {
        const insertOption = db.prepare(`
          INSERT INTO question_options (id, questionId, label, text, sortOrder)
          VALUES (?, ?, ?, ?, ?)
        `);

        for (const option of data.options) {
          insertOption.run(nanoid(), id, option.label, option.text, option.sortOrder);
        }
      }
    }

    return this.getById(id);
  }

  static delete(id: string): boolean {
    // First, delete all references in session_questions
    db.prepare('DELETE FROM session_questions WHERE questionId = ?').run(id);
    
    // Then delete the question (options will be deleted automatically due to CASCADE)
    const result = db.prepare('DELETE FROM questions WHERE id = ?').run(id);
    return result.changes > 0;
  }

  static duplicate(id: string): QuestionWithOptions | null {
    const original = this.getById(id);
    if (!original) return null;

    const { options, ...questionData } = original;
    const newQuestion = this.create({
      ...questionData,
      options: options?.map(o => ({ label: o.label, text: o.text, sortOrder: o.sortOrder })),
    });

    return newQuestion;
  }

  static getCategories(): string[] {
    const result = db.prepare('SELECT DISTINCT category FROM question_categories ORDER BY category').all() as { category: string }[];
    return result.map(r => r.category);
  }

  static incrementTimesUsed(id: string): void {
    db.prepare('UPDATE questions SET timesUsed = timesUsed + 1 WHERE id = ?').run(id);
  }

  static getNotesCount(questionId: string): number {
    const result = db.prepare(`
      SELECT COUNT(*) as count
      FROM session_questions
      WHERE questionId = ? AND notes IS NOT NULL AND notes != ''
    `).get(questionId) as { count: number };
    
    return result.count;
  }

  static getQuestionNotes(questionId: string): Array<{ sessionTitle: string; notes: string; askedAt: number }> {
    const result = db.prepare(`
      SELECT s.title as sessionTitle, sq.notes, sq.askedAt
      FROM session_questions sq
      JOIN sessions s ON sq.sessionId = s.id
      WHERE sq.questionId = ? AND sq.notes IS NOT NULL AND sq.notes != ''
      ORDER BY sq.askedAt DESC
      LIMIT 10
    `).all(questionId) as Array<{ sessionTitle: string; notes: string; askedAt: number }>;
    
    return result;
  }

  static clearQuestionNote(questionId: string, askedAt: number): boolean {
    const result = db.prepare(`
      UPDATE session_questions 
      SET notes = NULL 
      WHERE questionId = ? AND askedAt = ?
    `).run(questionId, askedAt);
    
    return result.changes > 0;
  }
}
