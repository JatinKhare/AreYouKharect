import express from 'express';
import { SessionService } from '../services/sessionService.js';
import { QuestionService } from '../services/questionService.js';

const router = express.Router();

// GET /api/sessions/:id/export/summary.csv
router.get('/:id/export/summary.csv', (req, res) => {
  try {
    const scoreboard = SessionService.getScoreboard(req.params.id);
    const events = SessionService.getEvents(req.params.id, 10000);

    const eventCountMap = new Map<string, number>();
    events.forEach(e => {
      eventCountMap.set(e.playerId, (eventCountMap.get(e.playerId) || 0) + 1);
    });

    let csv = 'Player Name,Final Score,Number of Events\n';
    scoreboard.forEach(player => {
      const numEvents = eventCountMap.get(player.id) || 0;
      csv += `"${player.name}",${player.score},${numEvents}\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="session-${req.params.id}-summary.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error exporting summary:', error);
    res.status(500).json({ error: 'Failed to export summary' });
  }
});

// GET /api/sessions/:id/export/events.csv
router.get('/:id/export/events.csv', (req, res) => {
  try {
    const events = SessionService.getEvents(req.params.id, 10000);

    let csv = 'Timestamp,Player Name,Delta,Reason,Question ID,Question Prompt\n';
    events.forEach(event => {
      const timestamp = new Date(event.createdAt).toISOString();
      const questionPrompt = event.questionPrompt ? event.questionPrompt.substring(0, 100) : '';
      csv += `"${timestamp}","${event.playerName}",${event.delta},"${event.reason || ''}","${event.questionId || ''}","${questionPrompt}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="session-${req.params.id}-events.csv"`);
    res.send(csv);
  } catch (error) {
    console.error('Error exporting events:', error);
    res.status(500).json({ error: 'Failed to export events' });
  }
});

export default router;
