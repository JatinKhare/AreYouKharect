import express from 'express';
import { QuestionService } from '../services/questionService.js';

const router = express.Router();

// GET /api/questions
router.get('/', (req, res) => {
  try {
    const filters = {
      search: req.query.search as string,
      category: req.query.category as string,
      difficulty: req.query.difficulty as string,
      type: req.query.type as string,
      hasImage: req.query.hasImage as string,
      sort: req.query.sort as string,
    };

    const questions = QuestionService.getAll(filters);
    res.json(questions);
  } catch (error) {
    console.error('Error fetching questions:', error);
    res.status(500).json({ error: 'Failed to fetch questions' });
  }
});

// GET /api/questions/categories
router.get('/categories', (req, res) => {
  try {
    const categories = QuestionService.getCategories();
    res.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

// GET /api/questions/:id
router.get('/:id', (req, res) => {
  try {
    const question = QuestionService.getById(req.params.id);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.json(question);
  } catch (error) {
    console.error('Error fetching question:', error);
    res.status(500).json({ error: 'Failed to fetch question' });
  }
});

// POST /api/questions
router.post('/', (req, res) => {
  try {
    const question = QuestionService.create(req.body);
    res.status(201).json(question);
  } catch (error) {
    console.error('Error creating question:', error);
    res.status(500).json({ error: 'Failed to create question' });
  }
});

// PUT /api/questions/:id
router.put('/:id', (req, res) => {
  try {
    const question = QuestionService.update(req.params.id, req.body);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.json(question);
  } catch (error) {
    console.error('Error updating question:', error);
    res.status(500).json({ error: 'Failed to update question' });
  }
});

// DELETE /api/questions/:id
router.delete('/:id', (req, res) => {
  try {
    const success = QuestionService.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting question:', error);
    res.status(500).json({ error: 'Failed to delete question' });
  }
});

// POST /api/questions/:id/duplicate
router.post('/:id/duplicate', (req, res) => {
  try {
    const question = QuestionService.duplicate(req.params.id);
    if (!question) {
      return res.status(404).json({ error: 'Question not found' });
    }
    res.status(201).json(question);
  } catch (error) {
    console.error('Error duplicating question:', error);
    res.status(500).json({ error: 'Failed to duplicate question' });
  }
});

// GET /api/questions/:id/notes
router.get('/:id/notes', (req, res) => {
  try {
    const notes = QuestionService.getQuestionNotes(req.params.id);
    res.json(notes);
  } catch (error) {
    console.error('Error fetching question notes:', error);
    res.status(500).json({ error: 'Failed to fetch question notes' });
  }
});

// DELETE /api/questions/:id/notes/:timestamp
router.delete('/:id/notes/:timestamp', (req, res) => {
  try {
    const askedAt = parseInt(req.params.timestamp);
    const success = QuestionService.clearQuestionNote(req.params.id, askedAt);
    if (!success) {
      return res.status(404).json({ error: 'Note not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error clearing question note:', error);
    res.status(500).json({ error: 'Failed to clear question note' });
  }
});

export default router;
