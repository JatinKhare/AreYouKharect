import { useState, useEffect } from 'react';
import { questionsApi, sessionsApi, Question } from '../api';
import './SessionQuestionsModal.css';

interface SessionQuestion {
  id: string;
  sessionId: string;
  questionId: string;
  askedAt?: number | null;
  notes?: string | null;
  sortOrder: number;
  question: Question;
}

interface SessionQuestionsModalProps {
  sessionId: string;
  sessionQuestions: SessionQuestion[];
  onClose: () => void;
  onUpdate: () => void;
}

export default function SessionQuestionsModal({
  sessionId,
  sessionQuestions,
  onClose,
  onUpdate,
}: SessionQuestionsModalProps) {
  const [allQuestions, setAllQuestions] = useState<Question[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [currentQuestions, setCurrentQuestions] = useState<SessionQuestion[]>(sessionQuestions);

  useEffect(() => {
    loadQuestions();
  }, []);

  useEffect(() => {
    setCurrentQuestions(sessionQuestions);
  }, [sessionQuestions]);

  const loadQuestions = async () => {
    try {
      const questions = await questionsApi.getAll();
      setAllQuestions(questions);
    } catch (err) {
      console.error('Failed to load questions:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async (questionId: string) => {
    try {
      await sessionsApi.addQuestion(sessionId, questionId);
      onUpdate();
    } catch (err) {
      alert('Failed to add question');
      console.error(err);
    }
  };

  const handleRemoveQuestion = async (sessionQuestionId: string, isAsked: boolean) => {
    if (isAsked) {
      if (!confirm('This question has been marked as asked. Are you sure you want to remove it?')) {
        return;
      }
    }

    try {
      await sessionsApi.removeQuestion(sessionId, sessionQuestionId);
      onUpdate();
    } catch (err) {
      alert('Failed to remove question');
      console.error(err);
    }
  };

  const handleUnmarkQuestion = async (questionId: string) => {
    try {
      await sessionsApi.unmarkAsked(sessionId, questionId);
      onUpdate();
    } catch (err) {
      alert('Failed to unmark question');
      console.error(err);
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newQuestions = [...currentQuestions];
    const draggedItem = newQuestions[draggedIndex];
    newQuestions.splice(draggedIndex, 1);
    newQuestions.splice(index, 0, draggedItem);

    setDraggedIndex(index);
    setCurrentQuestions(newQuestions);
  };

  const handleDragEnd = async () => {
    if (draggedIndex === null) return;

    const questionOrders = currentQuestions.map((sq, index) => ({
      id: sq.id,
      sortOrder: index,
    }));

    try {
      await sessionsApi.reorderQuestions(sessionId, questionOrders);
      onUpdate();
    } catch (err) {
      alert('Failed to reorder questions');
      console.error(err);
    }

    setDraggedIndex(null);
  };

  const filteredAvailableQuestions = allQuestions.filter(
    q =>
      !currentQuestions.find(sq => sq.questionId === q.id) &&
      (searchTerm === '' ||
        q.promptText.toLowerCase().includes(searchTerm.toLowerCase()) ||
        q.category.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content session-questions-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Manage Session Questions</h2>
          <button onClick={onClose} className="btn-close">×</button>
        </div>

        <div className="modal-body">
          <div className="questions-sections">
            <div className="current-questions-section">
              <h3>Current Questions ({currentQuestions.length})</h3>
              <div className="current-questions-list">
                {currentQuestions.length === 0 ? (
                  <p className="empty-message">No questions in this session yet.</p>
                ) : (
                  currentQuestions.map((sq, index) => (
                    <div
                      key={sq.id}
                      className={`question-item ${sq.askedAt ? 'asked' : ''}`}
                      draggable
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={e => handleDragOver(e, index)}
                      onDragEnd={handleDragEnd}
                    >
                      <div className="drag-handle">⋮⋮</div>
                      <div className="question-info">
                        <div className="question-text">{sq.question.promptText}</div>
                        <div className="question-meta">
                          <span className="category">{sq.question.category}</span>
                          <span className="difficulty">Difficulty: {sq.question.difficulty}</span>
                          {sq.askedAt && <span className="asked-badge">✓ Asked</span>}
                        </div>
                      </div>
                      <div className="question-actions">
                        {sq.askedAt && (
                          <button
                            onClick={() => handleUnmarkQuestion(sq.questionId)}
                            className="btn-secondary btn-small"
                            title="Mark as Not Asked"
                          >
                            Mark Not Asked
                          </button>
                        )}
                        <button
                          onClick={() => handleRemoveQuestion(sq.id, !!sq.askedAt)}
                          className="btn-danger btn-small"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="available-questions-section">
              <h3>Add Questions</h3>
              <input
                type="text"
                placeholder="Search questions..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="search-input"
              />
              <div className="available-questions-list">
                {loading ? (
                  <p>Loading...</p>
                ) : filteredAvailableQuestions.length === 0 ? (
                  <p className="empty-message">No questions available.</p>
                ) : (
                  filteredAvailableQuestions.map(q => (
                    <div key={q.id} className="question-item available">
                      <div className="question-info">
                        <div className="question-text">{q.promptText}</div>
                        <div className="question-meta">
                          <span className="category">{q.category}</span>
                          <span className="difficulty">Difficulty: {q.difficulty}</span>
                        </div>
                      </div>
                      <button
                        onClick={() => handleAddQuestion(q.id)}
                        className="btn-primary btn-small"
                      >
                        Add
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn-primary">
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
