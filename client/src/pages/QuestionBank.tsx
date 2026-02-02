import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { questionsApi, Question } from '../api';
import './QuestionBank.css';

const difficultyLabels: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very Hard',
};

export default function QuestionBank() {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [hasImageFilter, setHasImageFilter] = useState('');
  const [usageFilter, setUsageFilter] = useState('');
  const [customUsageCount, setCustomUsageCount] = useState('3');
  const [sort, setSort] = useState('newest');
  
  const [expandedNotes, setExpandedNotes] = useState<Record<string, Array<{ sessionTitle: string; notes: string; askedAt: number }>>>({});
  const [loadingNotes, setLoadingNotes] = useState<Record<string, boolean>>({});

  const loadQuestions = async () => {
    try {
      setLoading(true);
      const data = await questionsApi.getAll({
        search,
        category: categoryFilter,
        difficulty: difficultyFilter,
        type: typeFilter,
        hasImage: hasImageFilter,
        sort,
      });
      setQuestions(data);
      setError('');
    } catch (err) {
      setError('Failed to load questions');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuestions();
  }, [search, categoryFilter, difficultyFilter, typeFilter, hasImageFilter, usageFilter, customUsageCount, sort]);

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this question?')) return;

    try {
      await questionsApi.delete(id);
      loadQuestions();
    } catch (err) {
      alert('Failed to delete question');
      console.error(err);
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await questionsApi.duplicate(id);
      loadQuestions();
    } catch (err) {
      alert('Failed to duplicate question');
      console.error(err);
    }
  };

  const toggleNotes = async (questionId: string) => {
    if (expandedNotes[questionId]) {
      // Collapse
      const newExpanded = { ...expandedNotes };
      delete newExpanded[questionId];
      setExpandedNotes(newExpanded);
    } else {
      // Expand and load notes
      setLoadingNotes({ ...loadingNotes, [questionId]: true });
      try {
        const notes = await questionsApi.getNotes(questionId);
        setExpandedNotes({ ...expandedNotes, [questionId]: notes });
      } catch (err) {
        console.error('Failed to load notes:', err);
      } finally {
        setLoadingNotes({ ...loadingNotes, [questionId]: false });
      }
    }
  };

  const handleAcknowledgeNote = async (questionId: string, timestamp: number) => {
    try {
      await questionsApi.acknowledgeNote(questionId, timestamp);
      
      // Remove the note from the expanded notes
      const currentNotes = expandedNotes[questionId];
      const updatedNotes = currentNotes.filter(note => note.askedAt !== timestamp);
      
      if (updatedNotes.length === 0) {
        // If no notes left, collapse and reload questions to update count
        const newExpanded = { ...expandedNotes };
        delete newExpanded[questionId];
        setExpandedNotes(newExpanded);
        loadQuestions();
      } else {
        // Update the notes list
        setExpandedNotes({ ...expandedNotes, [questionId]: updatedNotes });
      }
    } catch (err) {
      alert('Failed to acknowledge feedback');
      console.error(err);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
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

  return (
    <div className="question-bank">
      <div className="page-header">
        <div>
          <h1>Question Bank</h1>
          {usageFilter && (
            <p className="filter-info">
              Showing {filteredQuestions.length} of {questions.length} questions
            </p>
          )}
        </div>
        <Link to="/bank/new" className="btn-primary">
          Add Question
        </Link>
      </div>

      <div className="filters">
        <input
          type="text"
          placeholder="Search questions..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="search-input"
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
          <option value="short">Short Answer</option>
        </select>

        <select value={hasImageFilter} onChange={(e) => setHasImageFilter(e.target.value)}>
          <option value="">Image: Any</option>
          <option value="true">Has Image</option>
          <option value="false">No Image</option>
        </select>

        <select value={usageFilter} onChange={(e) => setUsageFilter(e.target.value)}>
          <option value="">Usage: Any</option>
          <option value="unused">Unused (0 times)</option>
          <option value="custom">Used &lt; N times</option>
        </select>

        {usageFilter === 'custom' && (
          <input
            type="number"
            min="1"
            max="100"
            value={customUsageCount}
            onChange={(e) => setCustomUsageCount(e.target.value)}
            placeholder="Max uses"
            className="usage-count-input"
          />
        )}

        <select value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="newest">Newest First</option>
          <option value="most_used">Most Used</option>
          <option value="difficulty">By Difficulty</option>
        </select>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading questions...</div>
      ) : filteredQuestions.length === 0 ? (
        <div className="empty-state">
          <p>No questions found. {usageFilter ? 'Try adjusting the usage filter.' : 'Create your first question to get started!'}</p>
        </div>
      ) : (
        <div className="questions-list">
          {filteredQuestions.map(question => (
            <div key={question.id} className="question-card-wrapper">
              <div className="question-card">
                {question.imagePath && (
                  <div className="question-thumbnail">
                    <img src={question.imagePath} alt="Question preview" />
                  </div>
                )}
                
                <div className="question-main">
                  <div className="question-header">
                    {(question.categories || [question.category]).map((cat, idx) => (
                      <span key={idx} className="category-badge">{cat}</span>
                    ))}
                    <span className="difficulty-badge difficulty-{question.difficulty}">
                      {difficultyLabels[question.difficulty]}
                    </span>
                    <span className="type-badge">{question.type.toUpperCase()}</span>
                  </div>
                  
                  <p className="question-prompt">
                    {question.promptText.substring(0, 120)}
                    {question.promptText.length > 120 ? '...' : ''}
                  </p>
                  
                  <div className="question-meta">
                    <span>Used {question.timesUsed} times</span>
                    {question.notesCount && question.notesCount > 0 && (
                      <button 
                        onClick={() => toggleNotes(question.id)}
                        className="notes-toggle"
                      >
                        {expandedNotes[question.id] ? '📝 Hide Feedback' : `📝 View Feedback (${question.notesCount})`}
                      </button>
                    )}
                  </div>
                </div>

                <div className="question-actions">
                  <Link to={`/bank/${question.id}/edit`} className="btn-secondary btn-small">
                    Edit
                  </Link>
                  <button
                    onClick={() => handleDuplicate(question.id)}
                    className="btn-secondary btn-small"
                  >
                    Duplicate
                  </button>
                  <button
                    onClick={() => handleDelete(question.id)}
                    className="btn-danger btn-small"
                  >
                    Delete
                  </button>
                </div>
              </div>
              
              {expandedNotes[question.id] && (
                <div className="question-notes">
                  {loadingNotes[question.id] ? (
                    <div className="notes-loading">Loading feedback...</div>
                  ) : expandedNotes[question.id].length === 0 ? (
                    <div className="notes-empty">No feedback recorded for this question yet.</div>
                  ) : (
                    <div className="notes-list">
                      <h4>Session Feedback:</h4>
                      {expandedNotes[question.id].map((note, index) => (
                        <div key={index} className="note-item">
                          <div className="note-header">
                            <span className="note-session">📊 {note.sessionTitle}</span>
                            <span className="note-date">{formatDate(note.askedAt)}</span>
                          </div>
                          <div className="note-content">{note.notes}</div>
                          <div className="note-actions">
                            <button
                              onClick={() => handleAcknowledgeNote(question.id, note.askedAt)}
                              className="btn-acknowledge"
                              title="Acknowledge and remove this feedback"
                            >
                              ✓ Acknowledged
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
