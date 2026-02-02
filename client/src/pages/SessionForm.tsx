import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { sessionsApi, questionsApi, Question } from '../api';
import RandomQuizModal from '../components/RandomQuizModal';
import './SessionForm.css';

const difficultyLabels: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very Hard',
};

export default function SessionForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Session details, 2: Question selection
  
  // Step 1 fields
  const [title, setTitle] = useState('');
  const [mode, setMode] = useState<'individual' | 'team'>('individual');
  const [playerInput, setPlayerInput] = useState('');
  const [players, setPlayers] = useState<string[]>([]);
  
  // Step 2 fields
  const [questions, setQuestions] = useState<Question[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<string[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [usageFilter, setUsageFilter] = useState('');
  const [customUsageCount, setCustomUsageCount] = useState('3');
  const [showRandomQuizModal, setShowRandomQuizModal] = useState(false);
  
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (step === 2) {
      loadQuestions();
    }
  }, [step, search, categoryFilter, difficultyFilter, typeFilter, usageFilter, customUsageCount]);

  const loadQuestions = async () => {
    try {
      setLoadingQuestions(true);
      const data = await questionsApi.getAll({
        search,
        category: categoryFilter,
        difficulty: difficultyFilter,
        type: typeFilter,
      });
      setQuestions(data);
    } catch (err) {
      console.error('Failed to load questions:', err);
    } finally {
      setLoadingQuestions(false);
    }
  };

  const handleAddPlayer = (e?: React.FormEvent) => {
    e?.preventDefault();
    const name = playerInput.trim();
    if (name && !players.includes(name)) {
      setPlayers([...players, name]);
      setPlayerInput('');
    }
  };

  const handleRemovePlayer = (index: number) => {
    setPlayers(players.filter((_, i) => i !== index));
  };

  const handleNextStep = () => {
    if (!title.trim()) {
      alert('Session title is required');
      return;
    }

    if (players.length === 0) {
      alert('Add at least one player/team');
      return;
    }

    setStep(2);
  };

  const toggleQuestionSelection = (questionId: string) => {
    setSelectedQuestions(prev => 
      prev.includes(questionId) 
        ? prev.filter(id => id !== questionId)
        : [...prev, questionId]
    );
  };

  const moveQuestionUp = (index: number) => {
    if (index === 0) return;
    const newSelected = [...selectedQuestions];
    [newSelected[index - 1], newSelected[index]] = [newSelected[index], newSelected[index - 1]];
    setSelectedQuestions(newSelected);
  };

  const moveQuestionDown = (index: number) => {
    if (index === selectedQuestions.length - 1) return;
    const newSelected = [...selectedQuestions];
    [newSelected[index], newSelected[index + 1]] = [newSelected[index + 1], newSelected[index]];
    setSelectedQuestions(newSelected);
  };

  // Drag and drop handlers
  const handleDragStart = (e: React.DragEvent, index: number) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', index.toString());
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    const dragIndex = parseInt(e.dataTransfer.getData('text/plain'));
    
    if (dragIndex === dropIndex) return;

    const newSelected = [...selectedQuestions];
    const [draggedItem] = newSelected.splice(dragIndex, 1);
    newSelected.splice(dropIndex, 0, draggedItem);
    
    setSelectedQuestions(newSelected);
  };

  const handleSubmit = async () => {
    try {
      setSaving(true);
      const session = await sessionsApi.create({
        title: title.trim(),
        mode,
        players,
        selectedQuestions: selectedQuestions.length > 0 ? selectedQuestions : undefined,
      });
      navigate(`/sessions/${session.id}`);
    } catch (err) {
      alert('Failed to create session');
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleRandomQuizSelect = (selectedIds: string[]) => {
    setSelectedQuestions(selectedIds);
  };

  const categories = Array.from(new Set(questions.map(q => q.category)));
  
  // Apply usage filter client-side
  const filteredQuestions = questions.filter(q => {
    if (!usageFilter) return true;
    
    if (usageFilter === 'unused') {
      return q.timesUsed === 0;
    } else if (usageFilter === 'custom') {
      const maxCount = parseInt(customUsageCount) || 0;
      return q.timesUsed < maxCount;
    }
    return true;
  });
  
  const selectedQuestionsData = selectedQuestions.map(id => questions.find(q => q.id === id)).filter(Boolean) as Question[];

  return (
    <div className="session-form-page">
      <div className="page-header">
        <h1>New Session</h1>
        <div className="step-indicator">
          <span className={step === 1 ? 'active' : 'completed'}>1. Details</span>
          <span className={step === 2 ? 'active' : ''}>2. Questions</span>
        </div>
      </div>

      {step === 1 ? (
        <div className="session-form">
          <div className="form-group">
            <label>Session Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Friday Night Quiz"
              required
            />
          </div>

          <div className="form-group">
            <label>Mode *</label>
            <select value={mode} onChange={(e) => setMode(e.target.value as 'individual' | 'team')} required>
              <option value="individual">Individuals</option>
              <option value="team">Teams</option>
            </select>
          </div>

          <div className="form-group">
            <label>{mode === 'individual' ? 'Players' : 'Teams'} *</label>
            <div className="player-input">
              <input
                type="text"
                value={playerInput}
                onChange={(e) => setPlayerInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPlayer();
                  }
                }}
                placeholder={`Type ${mode === 'individual' ? 'player' : 'team'} name and press Enter`}
              />
              <button type="button" onClick={() => handleAddPlayer()} className="btn-secondary">
                Add
              </button>
            </div>

            <div className="players-list">
              {players.map((player, index) => (
                <div key={index} className="player-chip">
                  <span>{player}</span>
                  <button type="button" onClick={() => handleRemovePlayer(index)} className="remove-btn">
                    ×
                  </button>
                </div>
              ))}
            </div>

            {players.length === 0 && (
              <p className="help-text">Add at least one {mode === 'individual' ? 'player' : 'team'} to start</p>
            )}
          </div>

          <div className="form-actions">
            <button type="button" onClick={handleNextStep} className="btn-primary" disabled={players.length === 0}>
              Next: Select Questions
            </button>
            <button type="button" onClick={() => navigate('/sessions')} className="btn-secondary">
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <div className="question-selection">
          <div className="selection-header">
            <button 
              onClick={() => setShowRandomQuizModal(true)} 
              className="btn-primary btn-random"
              disabled={questions.length === 0}
            >
              🎲 Random Quiz Generator
            </button>
            <p className="help-text">Or manually select questions below</p>
          </div>

          <div className="selection-container">
            <div className="available-questions">
              <h3>Available Questions ({filteredQuestions.length})</h3>
              
              <div className="filters-compact">
                <input
                  type="text"
                  placeholder="Search..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
                <select value={difficultyFilter} onChange={(e) => setDifficultyFilter(e.target.value)}>
                  <option value="">All Difficulties</option>
                  {[1, 2, 3, 4, 5].map(d => (
                    <option key={d} value={d}>{difficultyLabels[d]}</option>
                  ))}
                </select>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="">All Types</option>
                  <option value="mcq">MCQ</option>
                  <option value="short">Short</option>
                </select>
                <select value={usageFilter} onChange={(e) => setUsageFilter(e.target.value)}>
                  <option value="">Usage: Any</option>
                  <option value="unused">Unused</option>
                  <option value="custom">Used &lt; N</option>
                </select>
                {usageFilter === 'custom' && (
                  <input
                    type="number"
                    min="1"
                    max="100"
                    value={customUsageCount}
                    onChange={(e) => setCustomUsageCount(e.target.value)}
                    placeholder="Max"
                    className="usage-count-input-compact"
                  />
                )}
              </div>

              {loadingQuestions ? (
                <div className="loading">Loading questions...</div>
              ) : (
                <div className="questions-list-selection">
                  {filteredQuestions.map(question => (
                    <div 
                      key={question.id} 
                      className={`question-item ${selectedQuestions.includes(question.id) ? 'selected' : ''}`}
                      onClick={() => toggleQuestionSelection(question.id)}
                    >
                      {question.imagePath && (
                        <div className="question-mini-thumbnail">
                          <img src={question.imagePath} alt="Preview" />
                        </div>
                      )}
                      <div className="question-item-content">
                        <div className="question-item-header">
                          <input 
                            type="checkbox" 
                            checked={selectedQuestions.includes(question.id)}
                            onChange={() => {}}
                          />
                          {(question.categories || [question.category]).map((cat, idx) => (
                            <span key={idx} className="category-badge">{cat}</span>
                          ))}
                          <span className="difficulty-badge">{difficultyLabels[question.difficulty]}</span>
                          <span className="type-badge">{question.type.toUpperCase()}</span>
                        </div>
                        <p className="question-text">
                          {question.promptText.substring(0, 80)}
                          {question.promptText.length > 80 ? '...' : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="selected-questions">
              <h3>Selected Questions ({selectedQuestions.length})</h3>
              <p className="help-text">Click and drag to reorder, or use arrows</p>
              
              {selectedQuestionsData.length === 0 ? (
                <div className="empty-selection">
                  <p>No questions selected yet. Click questions from the left to add them.</p>
                  <p className="note">You can also start the session without pre-selecting questions and pick them during the quiz.</p>
                </div>
              ) : (
                <div className="selected-list">
                  {selectedQuestionsData.map((question, index) => (
                    <div 
                      key={question.id} 
                      className="selected-item"
                      draggable
                      onDragStart={(e) => handleDragStart(e, index)}
                      onDragOver={handleDragOver}
                      onDrop={(e) => handleDrop(e, index)}
                    >
                      <span className="drag-handle" title="Drag to reorder">⋮⋮</span>
                      <span className="order-number">{index + 1}</span>
                      {question.imagePath && (
                        <div className="selected-mini-thumbnail">
                          <img src={question.imagePath} alt="Preview" />
                        </div>
                      )}
                      <div className="selected-item-content">
                        {(question.categories || [question.category]).map((cat, idx) => (
                          <span key={idx} className="category-badge">{cat}</span>
                        ))}
                        <p>{question.promptText.substring(0, 60)}...</p>
                      </div>
                      <div className="selected-item-actions">
                        <button 
                          type="button" 
                          onClick={() => moveQuestionUp(index)} 
                          disabled={index === 0}
                          className="btn-small"
                        >
                          ↑
                        </button>
                        <button 
                          type="button" 
                          onClick={() => moveQuestionDown(index)} 
                          disabled={index === selectedQuestionsData.length - 1}
                          className="btn-small"
                        >
                          ↓
                        </button>
                        <button 
                          type="button" 
                          onClick={() => toggleQuestionSelection(question.id)} 
                          className="btn-danger btn-small"
                        >
                          ×
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" onClick={() => setStep(1)} className="btn-secondary">
              Back
            </button>
            <button type="button" onClick={handleSubmit} className="btn-primary" disabled={saving}>
              {saving ? 'Creating...' : 'Start Session'}
            </button>
          </div>
        </div>
      )}

      {showRandomQuizModal && (
        <RandomQuizModal
          questions={questions}
          onClose={() => setShowRandomQuizModal(false)}
          onSelect={handleRandomQuizSelect}
        />
      )}
    </div>
  );
}
