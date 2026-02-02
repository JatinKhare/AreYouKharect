import { useState, useEffect } from 'react';
import { questionsApi, Question } from '../api';
import './QuestionPickerModal.css';

interface QuestionPickerModalProps {
  onSelect: (questionId: string) => void;
  onClose: () => void;
}

const difficultyLabels: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very Hard',
};

export default function QuestionPickerModal({ onSelect, onClose }: QuestionPickerModalProps) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');

  useEffect(() => {
    loadQuestions();
  }, [search, categoryFilter, difficultyFilter, typeFilter]);

  const loadQuestions = async () => {
    try {
      setLoading(true);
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
      setLoading(false);
    }
  };

  const categories = Array.from(new Set(questions.map(q => q.category)));

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content question-picker-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Pick a Question</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>

        <div className="picker-filters">
          <input
            type="text"
            placeholder="Search questions..."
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
            <option value="short">Short Answer</option>
          </select>
        </div>

        {loading ? (
          <div className="loading">Loading questions...</div>
        ) : questions.length === 0 ? (
          <div className="empty-state">No questions found</div>
        ) : (
          <div className="questions-list">
            {questions.map(question => (
              <div key={question.id} className="picker-question-item" onClick={() => onSelect(question.id)}>
                <div className="picker-question-header">
                  <span className="category-badge">{question.category}</span>
                  <span className="difficulty-badge">
                    {difficultyLabels[question.difficulty]}
                  </span>
                  <span className="type-badge">{question.type.toUpperCase()}</span>
                </div>
                <p className="picker-question-prompt">
                  {question.promptText.substring(0, 120)}
                  {question.promptText.length > 120 ? '...' : ''}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
