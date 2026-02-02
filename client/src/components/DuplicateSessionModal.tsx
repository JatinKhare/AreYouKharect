import { useState } from 'react';
import { sessionsApi } from '../api';
import './DuplicateSessionModal.css';

interface DuplicateSessionModalProps {
  sessionId: string;
  originalTitle: string;
  originalMode: 'individual' | 'team';
  onClose: () => void;
  onSuccess: () => void;
}

export default function DuplicateSessionModal({
  sessionId,
  originalTitle,
  originalMode,
  onClose,
  onSuccess,
}: DuplicateSessionModalProps) {
  const [title, setTitle] = useState(`${originalTitle} (Copy)`);
  const [mode, setMode] = useState<'individual' | 'team'>(originalMode);
  const [players, setPlayers] = useState<string[]>(['']);
  const [newPlayerName, setNewPlayerName] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleAddPlayer = () => {
    if (newPlayerName.trim()) {
      setPlayers([...players.filter(p => p.trim()), newPlayerName.trim(), '']);
      setNewPlayerName('');
    }
  };

  const handleRemovePlayer = (index: number) => {
    setPlayers(players.filter((_, i) => i !== index));
  };

  const handlePlayerInputChange = (index: number, value: string) => {
    const newPlayers = [...players];
    newPlayers[index] = value;
    
    // Auto-add empty field when typing in last field
    if (index === players.length - 1 && value.trim()) {
      newPlayers.push('');
    }
    
    setPlayers(newPlayers);
  };

  const handleKeyPress = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = players[index].trim();
      if (value) {
        // Move to next input or add new one
        const nextIndex = index + 1;
        if (nextIndex >= players.length) {
          setPlayers([...players, '']);
        }
        // Focus next input
        setTimeout(() => {
          const inputs = document.querySelectorAll('.player-input');
          if (inputs[nextIndex]) {
            (inputs[nextIndex] as HTMLInputElement).focus();
          }
        }, 0);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const validPlayers = players.filter(p => p.trim());
    
    if (!title.trim()) {
      alert('Please enter a session title');
      return;
    }
    
    if (validPlayers.length === 0) {
      alert('Please add at least one player/team');
      return;
    }

    try {
      setSubmitting(true);
      await sessionsApi.duplicate(sessionId, title.trim(), validPlayers);
      alert('Session duplicated successfully!');
      onSuccess();
      onClose();
    } catch (err) {
      alert('Failed to duplicate session');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content duplicate-session-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Duplicate Session</h2>
          <button onClick={onClose} className="btn-close">×</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="form-group">
            <label>New Session Title *</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Enter session title"
              required
            />
          </div>

          <div className="form-group">
            <label>Mode *</label>
            <div className="mode-selector">
              <label className={`mode-option ${mode === 'individual' ? 'active' : ''}`}>
                <input
                  type="radio"
                  value="individual"
                  checked={mode === 'individual'}
                  onChange={() => setMode('individual')}
                />
                <span>Individuals</span>
              </label>
              <label className={`mode-option ${mode === 'team' ? 'active' : ''}`}>
                <input
                  type="radio"
                  value="team"
                  checked={mode === 'team'}
                  onChange={() => setMode('team')}
                />
                <span>Teams</span>
              </label>
            </div>
          </div>

          <div className="form-group">
            <label>{mode === 'individual' ? 'Players' : 'Teams'} *</label>
            <div className="players-list">
              {players.map((player, index) => (
                <div key={index} className="player-row">
                  <input
                    type="text"
                    className="player-input"
                    value={player}
                    onChange={e => handlePlayerInputChange(index, e.target.value)}
                    onKeyPress={e => handleKeyPress(e, index)}
                    placeholder={`${mode === 'individual' ? 'Player' : 'Team'} name`}
                  />
                  {players.length > 1 && player.trim() && (
                    <button
                      type="button"
                      onClick={() => handleRemovePlayer(index)}
                      className="btn-danger btn-small"
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}
            </div>
            <p className="hint">Press Enter to add another</p>
          </div>

          <div className="info-box">
            <strong>ℹ️ Note:</strong> This will duplicate all questions from "{originalTitle}" with the new players/teams you specify.
          </div>

          <div className="modal-footer">
            <button type="button" onClick={onClose} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary" disabled={submitting}>
              {submitting ? 'Duplicating...' : 'Create Duplicate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
