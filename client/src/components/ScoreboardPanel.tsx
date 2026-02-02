import { useState } from 'react';
import { SessionPlayer, ScoreEvent } from '../api';
import './ScoreboardPanel.css';

interface ScoreboardPanelProps {
  players: SessionPlayer[];
  recentEvents: ScoreEvent[];
  onScoreChange: (playerId: string, delta: number, reason?: string) => void;
  onUndo: () => void;
  currentScore?: { base: number; effective: number; negative: number } | null;
}

export default function ScoreboardPanel({ players, recentEvents, onScoreChange, onUndo, currentScore }: ScoreboardPanelProps) {
  const [customScores, setCustomScores] = useState<Record<string, string>>({});
  const [showHistory, setShowHistory] = useState(false);
  const [customScorePlayer, setCustomScorePlayer] = useState<string | null>(null);

  const handleCustomScore = (playerId: string) => {
    const value = customScores[playerId];
    if (!value) return;

    const delta = parseInt(value);
    if (isNaN(delta)) {
      alert('Invalid number');
      return;
    }

    onScoreChange(playerId, delta, 'Custom adjustment');
    setCustomScores({ ...customScores, [playerId]: '' });
    setCustomScorePlayer(null);
  };

  const formatTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString();
  };

  // Use current effective score for quick buttons
  const positiveScore = currentScore?.effective || 10;
  const negativeScore = currentScore?.negative || 10;

  return (
    <div className="scoreboard-panel panel">
      <h2>Scoreboard</h2>

      <div className="scoreboard-actions">
        <button onClick={onUndo} className="btn-secondary btn-small">
          Undo Last
        </button>
        <button onClick={() => setShowHistory(!showHistory)} className="btn-secondary btn-small">
          {showHistory ? 'Hide' : 'Show'} History
        </button>
      </div>

      <div className="players-list">
        {players.map(player => (
          <div key={player.id} className="player-row">
            <div className="player-info">
              <span className="player-name">{player.name}</span>
              <span className="player-score">{player.score || 0}</span>
            </div>
            <div className="score-buttons">
              <button onClick={() => onScoreChange(player.id, positiveScore, 'Correct answer')} className="btn-success btn-small">
                +{positiveScore}
              </button>
              <button onClick={() => onScoreChange(player.id, -negativeScore, 'Wrong answer')} className="btn-danger btn-small">
                -{negativeScore}
              </button>
              {customScorePlayer === player.id ? (
                <div className="custom-score-input">
                  <input
                    type="number"
                    placeholder="±"
                    value={customScores[player.id] || ''}
                    onChange={(e) => setCustomScores({ ...customScores, [player.id]: e.target.value })}
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleCustomScore(player.id);
                      }
                    }}
                    autoFocus
                  />
                  <button onClick={() => handleCustomScore(player.id)} className="btn-secondary btn-small">
                    ✓
                  </button>
                  <button onClick={() => setCustomScorePlayer(null)} className="btn-secondary btn-small">
                    ✕
                  </button>
                </div>
              ) : (
                <button 
                  onClick={() => setCustomScorePlayer(player.id)} 
                  className="btn-secondary btn-small btn-custom"
                >
                  Custom
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showHistory && (
        <div className="score-history">
          <h3>Recent Score Changes</h3>
          {recentEvents.length === 0 ? (
            <p className="empty-history">No score changes yet</p>
          ) : (
            <div className="events-list">
              {recentEvents.map(event => (
                <div key={event.id} className="event-item">
                  <span className="event-time">{formatTime(event.createdAt)}</span>
                  <span className="event-player">{event.playerName}</span>
                  <span className={`event-delta ${event.delta >= 0 ? 'positive' : 'negative'}`}>
                    {event.delta >= 0 ? '+' : ''}{event.delta}
                  </span>
                  {event.reason && <span className="event-reason">{event.reason}</span>}
                  {event.questionPrompt && (
                    <span className="event-question">{event.questionPrompt.substring(0, 50)}...</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
