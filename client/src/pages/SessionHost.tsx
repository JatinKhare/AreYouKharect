import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { sessionsApi, questionsApi, Session, SessionPlayer, ScoreEvent, Question } from '../api';
import QuestionPanel from '../components/QuestionPanel';
import ScoreboardPanel from '../components/ScoreboardPanel';
import BuzzerPanel from '../components/BuzzerPanel';
import QuestionPickerModal from '../components/QuestionPickerModal';
import SessionQuestionsModal from '../components/SessionQuestionsModal';
import './SessionHost.css';

interface SessionQuestionWithDetails {
  id: string;
  sessionId: string;
  questionId: string;
  askedAt?: number | null;
  notes?: string | null;
  sortOrder: number;
  question: Question;
}

export default function SessionHost() {
  const { id } = useParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [session, setSession] = useState<Session | null>(null);
  const [scoreboard, setScoreboard] = useState<SessionPlayer[]>([]);
  const [recentEvents, setRecentEvents] = useState<ScoreEvent[]>([]);
  const [selectedQuestions, setSelectedQuestions] = useState<SessionQuestionWithDetails[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number | null>(null);
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [currentScore, setCurrentScore] = useState<{ base: number; effective: number; negative: number } | null>(null);

  const [showQuestionPicker, setShowQuestionPicker] = useState(false);
  const [showQuestionsManager, setShowQuestionsManager] = useState(false);

  useEffect(() => {
    if (id) {
      loadSession();
    }
  }, [id]);

  const loadSession = async () => {
    if (!id) return;

    try {
      setLoading(true);
      const data = await sessionsApi.getById(id);
      setSession(data.session);
      setScoreboard(data.scoreboard);
      setRecentEvents(data.recentEvents);
      setSelectedQuestions(data.selectedQuestions || []);
      
      // Auto-select first question if available and no question is already selected
      if (data.selectedQuestions && data.selectedQuestions.length > 0 && !selectedQuestion) {
        setCurrentQuestionIndex(0);
        setSelectedQuestion(data.selectedQuestions[0].question);
      }
      
      setError('');
    } catch (err) {
      setError('Failed to load session');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const refreshScoreboard = async () => {
    if (!id) return;
    try {
      const data = await sessionsApi.getScoreboard(id);
      setScoreboard(data);
      const events = await sessionsApi.getEvents(id, 20);
      setRecentEvents(events);
    } catch (err) {
      console.error('Failed to refresh scoreboard:', err);
    }
  };

  const handleQuestionSelected = async (questionId: string) => {
    if (!id) return;
    try {
      await sessionsApi.selectQuestion(id, questionId);
      const question = await questionsApi.getById(questionId);
      setSelectedQuestion(question);
      setCurrentQuestionIndex(null); // Manual selection clears the index
      setShowQuestionPicker(false);
    } catch (err) {
      alert('Failed to select question');
      console.error(err);
    }
  };

  const handleMarkAsked = async (notes?: string) => {
    if (!id || !selectedQuestion) return;
    try {
      await sessionsApi.markAsked(id, selectedQuestion.id, notes);
      
      // Reload session data to get updated askedAt timestamps
      const data = await sessionsApi.getById(id);
      setSelectedQuestions(data.selectedQuestions || []);
      
      // Don't auto-navigate anymore - let user control when to move to next
      // Just refresh the current question's asked status
    } catch (err) {
      alert('Failed to mark question as asked');
      console.error(err);
    }
  };

  const navigateToQuestion = (index: number) => {
    if (index >= 0 && index < selectedQuestions.length) {
      setCurrentQuestionIndex(index);
      setSelectedQuestion(selectedQuestions[index].question);
    }
  };

  const handleScoreUpdate = (scores: { base: number; effective: number; negative: number }) => {
    setCurrentScore(scores);
  };

  const handleScoreChange = async (playerId: string, delta: number, reason?: string) => {
    if (!id) return;
    try {
      await sessionsApi.addScore(id, playerId, delta, reason, selectedQuestion?.id);
      await refreshScoreboard();
    } catch (err) {
      alert('Failed to update score');
      console.error(err);
    }
  };

  const handleUndo = async () => {
    if (!id) return;
    if (!confirm('Undo the last score change?')) return;

    try {
      await sessionsApi.undoLast(id);
      await refreshScoreboard();
    } catch (err) {
      alert('Failed to undo');
      console.error(err);
    }
  };

  const handleExportSummary = () => {
    window.open(`/api/sessions/${id}/export/summary.csv`, '_blank');
  };

  const handleExportEvents = () => {
    window.open(`/api/sessions/${id}/export/events.csv`, '_blank');
  };

  if (loading) {
    return <div className="loading">Loading session...</div>;
  }

  if (error || !session) {
    return <div className="error">{error || 'Session not found'}</div>;
  }

  return (
    <div className="session-host">
      <div className="session-header">
        <div>
          <h1>{session.title}</h1>
          <span className="mode-badge">{session.mode === 'individual' ? 'Individuals' : 'Teams'}</span>
        </div>
        <div className="header-actions">
          <button onClick={handleExportSummary} className="btn-secondary btn-small">
            Export Summary
          </button>
          <button onClick={handleExportEvents} className="btn-secondary btn-small">
            Export Events
          </button>
        </div>
      </div>

      {selectedQuestions.length > 0 && (
        <div className="question-navigation">
          <div className="question-nav-header">
            <h3>Pre-selected Questions ({selectedQuestions.length})</h3>
            <button 
              onClick={() => setShowQuestionsManager(true)} 
              className="btn-secondary btn-small"
            >
              Edit Questions
            </button>
          </div>
          <div className="question-nav-list">
            {selectedQuestions.map((sq, index) => (
              <button
                key={sq.id}
                className={`question-nav-item ${currentQuestionIndex === index ? 'active' : ''} ${sq.askedAt ? 'asked' : ''}`}
                onClick={() => navigateToQuestion(index)}
              >
                <span className="nav-number">{index + 1}</span>
                <span className="nav-preview">
                  {sq.question.promptText.substring(0, 40)}...
                </span>
                {sq.askedAt && <span className="asked-badge">✓</span>}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="session-grid">
        <div className="question-area">
          <QuestionPanel
            question={selectedQuestion}
            onPickQuestion={() => setShowQuestionPicker(true)}
            onMarkAsked={handleMarkAsked}
            currentIndex={currentQuestionIndex}
            totalQuestions={selectedQuestions.length}
            onPrevious={currentQuestionIndex !== null && currentQuestionIndex > 0 ? () => navigateToQuestion(currentQuestionIndex - 1) : undefined}
            onNext={currentQuestionIndex !== null && currentQuestionIndex < selectedQuestions.length - 1 ? () => navigateToQuestion(currentQuestionIndex + 1) : undefined}
            onScoreChange={handleScoreUpdate}
            isQuestionAsked={currentQuestionIndex !== null ? !!selectedQuestions[currentQuestionIndex]?.askedAt : false}
          />
        </div>

        <div className="scoreboard-area">
          <ScoreboardPanel
            players={scoreboard}
            recentEvents={recentEvents}
            onScoreChange={handleScoreChange}
            onUndo={handleUndo}
            currentScore={currentScore}
          />
        </div>
      </div>

      {showQuestionPicker && (
        <QuestionPickerModal
          onSelect={handleQuestionSelected}
          onClose={() => setShowQuestionPicker(false)}
        />
      )}

      {showQuestionsManager && id && (
        <SessionQuestionsModal
          sessionId={id}
          sessionQuestions={selectedQuestions}
          onClose={() => setShowQuestionsManager(false)}
          onUpdate={loadSession}
        />
      )}
    </div>
  );
}
