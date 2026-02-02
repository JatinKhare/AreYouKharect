import express from 'express';
import { SessionService } from '../services/sessionService.js';

const router = express.Router();

// GET /api/sessions
router.get('/', (req, res) => {
  try {
    const sessions = SessionService.getAll();
    res.json(sessions);
  } catch (error) {
    console.error('Error fetching sessions:', error);
    res.status(500).json({ error: 'Failed to fetch sessions' });
  }
});

// POST /api/sessions
router.post('/', (req, res) => {
  try {
    const { title, mode, players, selectedQuestions } = req.body;
    
    if (!title || !mode || !players || !Array.isArray(players)) {
      return res.status(400).json({ error: 'Invalid session data' });
    }

    const session = SessionService.create({ title, mode, players, selectedQuestions });
    res.status(201).json(session);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Failed to create session' });
  }
});

// GET /api/sessions/:id
router.get('/:id', (req, res) => {
  try {
    const sessionData = SessionService.getSessionWithDetails(req.params.id);
    if (!sessionData) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json(sessionData);
  } catch (error) {
    console.error('Error fetching session:', error);
    res.status(500).json({ error: 'Failed to fetch session' });
  }
});

// POST /api/sessions/:id/select-question
router.post('/:id/select-question', (req, res) => {
  try {
    const { questionId } = req.body;
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }

    SessionService.selectQuestion(req.params.id, questionId);
    res.json({ success: true });
  } catch (error) {
    console.error('Error selecting question:', error);
    res.status(500).json({ error: 'Failed to select question' });
  }
});

// POST /api/sessions/:id/mark-asked
router.post('/:id/mark-asked', (req, res) => {
  try {
    const { questionId, notes } = req.body;
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }

    const sessionQuestion = SessionService.markQuestionAsked({
      sessionId: req.params.id,
      questionId,
      notes,
    });

    res.status(201).json(sessionQuestion);
  } catch (error) {
    console.error('Error marking question as asked:', error);
    res.status(500).json({ error: 'Failed to mark question as asked' });
  }
});

// POST /api/sessions/:id/unmark-asked
router.post('/:id/unmark-asked', (req, res) => {
  try {
    const { questionId } = req.body;
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }

    const success = SessionService.unmarkQuestionAsked(req.params.id, questionId);
    if (!success) {
      return res.status(404).json({ error: 'Question not found in session' });
    }

    res.json({ success: true });
  } catch (error) {
    console.error('Error unmarking question as asked:', error);
    res.status(500).json({ error: 'Failed to unmark question as asked' });
  }
});

// POST /api/sessions/:id/score
router.post('/:id/score', (req, res) => {
  try {
    const { playerId, delta, reason, questionId } = req.body;
    
    if (!playerId || delta === undefined) {
      return res.status(400).json({ error: 'playerId and delta are required' });
    }

    const event = SessionService.addScoreEvent({
      sessionId: req.params.id,
      playerId,
      delta: parseInt(delta),
      reason,
      questionId,
    });

    res.status(201).json(event);
  } catch (error) {
    console.error('Error adding score event:', error);
    res.status(500).json({ error: 'Failed to add score event' });
  }
});

// POST /api/sessions/:id/undo-last
router.post('/:id/undo-last', (req, res) => {
  try {
    const success = SessionService.undoLastEvent(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'No events to undo' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error undoing last event:', error);
    res.status(500).json({ error: 'Failed to undo last event' });
  }
});

// GET /api/sessions/:id/scoreboard
router.get('/:id/scoreboard', (req, res) => {
  try {
    const scoreboard = SessionService.getScoreboard(req.params.id);
    res.json(scoreboard);
  } catch (error) {
    console.error('Error fetching scoreboard:', error);
    res.status(500).json({ error: 'Failed to fetch scoreboard' });
  }
});

// GET /api/sessions/:id/events
router.get('/:id/events', (req, res) => {
  try {
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
    const events = SessionService.getEvents(req.params.id, limit);
    res.json(events);
  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({ error: 'Failed to fetch events' });
  }
});

// DELETE /api/sessions/:id
router.delete('/:id', (req, res) => {
  try {
    const success = SessionService.delete(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting session:', error);
    res.status(500).json({ error: 'Failed to delete session' });
  }
});

// GET /api/sessions/archived/list
router.get('/archived/list', (req, res) => {
  try {
    const sessions = SessionService.getAllArchived();
    res.json(sessions);
  } catch (error) {
    console.error('Error fetching archived sessions:', error);
    res.status(500).json({ error: 'Failed to fetch archived sessions' });
  }
});

// POST /api/sessions/:id/archive
router.post('/:id/archive', (req, res) => {
  try {
    const success = SessionService.archiveSession(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error archiving session:', error);
    res.status(500).json({ error: 'Failed to archive session' });
  }
});

// POST /api/sessions/:id/unarchive
router.post('/:id/unarchive', (req, res) => {
  try {
    const success = SessionService.unarchiveSession(req.params.id);
    if (!success) {
      return res.status(404).json({ error: 'Session not found' });
    }
    res.json({ success: true });
  } catch (error) {
    console.error('Error unarchiving session:', error);
    res.status(500).json({ error: 'Failed to unarchive session' });
  }
});

// POST /api/sessions/:id/duplicate
router.post('/:id/duplicate', (req, res) => {
  try {
    const { title, players } = req.body;
    if (!title) {
      return res.status(400).json({ error: 'title is required' });
    }
    
    if (!players || !Array.isArray(players) || players.length === 0) {
      return res.status(400).json({ error: 'players array is required' });
    }

    const newSession = SessionService.duplicateSession(req.params.id, title, players);
    if (!newSession) {
      return res.status(404).json({ error: 'Session not found' });
    }

    res.status(201).json(newSession);
  } catch (error) {
    console.error('Error duplicating session:', error);
    res.status(500).json({ error: 'Failed to duplicate session' });
  }
});

// POST /api/sessions/:id/questions
router.post('/:id/questions', (req, res) => {
  try {
    const { questionId } = req.body;
    if (!questionId) {
      return res.status(400).json({ error: 'questionId is required' });
    }

    const success = SessionService.addQuestionToSession(req.params.id, questionId);
    res.status(201).json({ success });
  } catch (error) {
    console.error('Error adding question to session:', error);
    res.status(500).json({ error: 'Failed to add question to session' });
  }
});

// DELETE /api/sessions/:id/questions/:questionId
router.delete('/:id/questions/:questionId', (req, res) => {
  try {
    const success = SessionService.removeQuestionFromSession(req.params.questionId);
    if (!success) {
      return res.status(404).json({ error: 'Question not found in session' });
    }
    res.status(204).send();
  } catch (error) {
    console.error('Error removing question from session:', error);
    res.status(500).json({ error: 'Failed to remove question from session' });
  }
});

// PUT /api/sessions/:id/questions/reorder
router.put('/:id/questions/reorder', (req, res) => {
  try {
    const { questionOrders } = req.body;
    if (!questionOrders || !Array.isArray(questionOrders)) {
      return res.status(400).json({ error: 'questionOrders array is required' });
    }

    const success = SessionService.updateSessionQuestionOrder(req.params.id, questionOrders);
    res.json({ success });
  } catch (error) {
    console.error('Error reordering questions:', error);
    res.status(500).json({ error: 'Failed to reorder questions' });
  }
});

export default router;
