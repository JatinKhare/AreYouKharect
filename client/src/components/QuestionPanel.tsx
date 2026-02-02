import { useState, useEffect } from 'react';
import { Question } from '../api';
import './QuestionPanel.css';

interface QuestionPanelProps {
  question: Question | null;
  onPickQuestion: () => void;
  onMarkAsked: (notes?: string) => void;
  currentIndex?: number | null;
  totalQuestions?: number;
  onPrevious?: () => void;
  onNext?: () => void;
  onScoreChange?: (scores: { base: number; effective: number; negative: number }) => void;
  isQuestionAsked?: boolean;
}

export default function QuestionPanel({ 
  question, 
  onPickQuestion, 
  onMarkAsked,
  currentIndex,
  totalQuestions,
  onPrevious,
  onNext,
  onScoreChange,
  isQuestionAsked = false
}: QuestionPanelProps) {
  const [showHint1, setShowHint1] = useState(false);
  const [showHint2, setShowHint2] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [notes, setNotes] = useState('');
  const [questionAsked, setQuestionAsked] = useState(isQuestionAsked);

  // Reset states when question changes
  useEffect(() => {
    setShowAnswer(false);
    setShowHint1(false);
    setShowHint2(false);
    setNotes('');
    setQuestionAsked(isQuestionAsked);
  }, [question?.id, isQuestionAsked]);

  const handleMarkAsked = () => {
    onMarkAsked(notes.trim() || undefined);
    setShowHint1(false);
    setShowHint2(false);
    setNotes('');
    setQuestionAsked(true);
  };

  // Calculate effective score based on difficulty and hints shown
  const calculateScore = () => {
    if (!question) return { base: 0, effective: 0, negative: 0 };

    // Base scores by difficulty (1=Very Easy, 2=Easy, 3=Medium, 4=Hard, 5=Very Hard)
    const baseScores = [10, 20, 30, 40, 50];
    const base = baseScores[question.difficulty - 1];

    // Penalty scores after hint1
    const hint1Scores = [5, 5, 10, 10, 10];
    // Penalty scores after hint2
    const hint2Scores = [8, 10, 15, 20, 20];

    let effective = base;
    if (showHint2) {
      effective = hint2Scores[question.difficulty - 1];
    } else if (showHint1) {
      effective = hint1Scores[question.difficulty - 1];
    }

    return { base, effective, negative: effective };
  };

  const scores = calculateScore();
  
  // Notify parent when score changes (due to hints)
  useEffect(() => {
    if (onScoreChange && question) {
      onScoreChange(scores);
    }
  }, [showHint1, showHint2, question?.id]);

  const difficultyLabels: Record<number, string> = {
    1: 'Very Easy',
    2: 'Easy',
    3: 'Medium',
    4: 'Hard',
    5: 'Very Hard',
  };

  return (
    <div className="question-panel panel">
      <div className="panel-header">
        <h2>Question Panel</h2>
        {currentIndex !== null && currentIndex !== undefined && totalQuestions && totalQuestions > 0 && (
          <div className="question-counter">
            Question {currentIndex + 1} of {totalQuestions}
          </div>
        )}
      </div>

      <div className="question-actions-top">
        {onPrevious && (
          <button onClick={onPrevious} className="btn-secondary">
            ← Previous
          </button>
        )}
        <button onClick={onPickQuestion} className="btn-primary" style={{ flex: 1 }}>
          Pick Question
        </button>
        {onNext && (
          <button onClick={onNext} className="btn-secondary">
            Next →
          </button>
        )}
      </div>

      {question ? (
        <>
          <div className="question-content-wrapper">
            <div className="question-display">
              <div className="question-meta-row">
                {(question.categories || [question.category]).map((cat, idx) => (
                  <span key={idx} className="category-badge">{cat}</span>
                ))}
                <span className="type-badge">{question.type.toUpperCase()}</span>
                <span className="difficulty-badge">{difficultyLabels[question.difficulty]}</span>
              </div>

              {!showAnswer ? (
                <>
                  <div className="question-prompt">
                    {question.promptText}
                  </div>

                  {question.imagePath && (
                    <div className="question-image">
                      <img src={question.imagePath} alt="Question" />
                    </div>
                  )}

                  {question.type === 'mcq' && question.options && (
                    <div className="question-options">
                      {question.options.map(option => (
                        <div key={option.id} className="option-item">
                          <span className="option-label">{option.label}.</span>
                          <span>{option.text}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="hints-section">
                    {question.hint1 && (
                      <div className="hint-item">
                        <button onClick={() => setShowHint1(!showHint1)} className="btn-secondary btn-small">
                          {showHint1 ? 'Hide' : 'Show'} Hint 1
                        </button>
                        {showHint1 && <p className="hint-text">{question.hint1}</p>}
                      </div>
                    )}
                    {question.hint2 && (
                      <div className="hint-item">
                        <button onClick={() => setShowHint2(!showHint2)} className="btn-secondary btn-small">
                          {showHint2 ? 'Hide' : 'Show'} Hint 2
                        </button>
                        {showHint2 && <p className="hint-text">{question.hint2}</p>}
                      </div>
                    )}
                  </div>

                  {!questionAsked && (
                    <div className="notes-section">
                      <label>Notes (optional)</label>
                      <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Add notes about this question..."
                        rows={2}
                      />
                    </div>
                  )}
                </>
              ) : (
                <>
                  <div className="answer-display">
                    <h3>Answer:</h3>
                    {question.correctAnswer && (
                      <div className="correct-answer">
                        <strong>Correct:</strong> {question.correctAnswer}
                      </div>
                    )}
                    {question.answerText && (
                      <div className="answer-explanation">
                        {question.answerText}
                      </div>
                    )}
                    {question.answerImagePath && (
                      <div className="answer-image">
                        <img src={question.answerImagePath} alt="Answer" />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="question-actions-bottom">
            {!questionAsked ? (
              <button onClick={handleMarkAsked} className="btn-success">
                Mark as Asked
              </button>
            ) : (
              <div className="answer-reveal-section">
                <button 
                  onClick={() => setShowAnswer(!showAnswer)} 
                  className="btn-primary"
                >
                  {showAnswer ? '🔒 Hide Answer' : '🔓 Reveal Answer'}
                </button>
                {onNext && (
                  <button onClick={onNext} className="btn-success">
                    Next Question →
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="question-content-wrapper">
          <div className="no-question">
            <p>No question selected. Click "Pick Question" to start.</p>
          </div>
        </div>
      )}
    </div>
  );
}
