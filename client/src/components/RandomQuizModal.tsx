import { useState, useEffect } from 'react';
import { Question } from '../api';
import './RandomQuizModal.css';

const difficultyLabels: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very Hard',
};

interface RandomQuizModalProps {
  questions: Question[];
  onClose: () => void;
  onSelect: (selectedIds: string[]) => void;
}

export default function RandomQuizModal({ questions, onClose, onSelect }: RandomQuizModalProps) {
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [matchMode, setMatchMode] = useState<'any' | 'all'>('any');
  const [totalQuestions, setTotalQuestions] = useState(10);
  const [difficultyDistribution, setDifficultyDistribution] = useState({
    1: 20, // Very Easy - 20%
    2: 20, // Easy - 20%
    3: 30, // Medium - 30%
    4: 20, // Hard - 20%
    5: 10, // Very Hard - 10%
  });

  // Get unique categories from available questions (from categories array)
  const categories = Array.from(new Set(
    questions.flatMap(q => q.categories || [q.category, q.secondaryCategory].filter(Boolean) as string[])
  )).sort();
  const allCategoriesSelected = selectedCategories.length === categories.length;

  useEffect(() => {
    // Select all categories by default
    setSelectedCategories(categories);
  }, []);

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const toggleAllCategories = () => {
    if (allCategoriesSelected) {
      setSelectedCategories([]);
    } else {
      setSelectedCategories(categories);
    }
  };

  const handleDifficultyChange = (difficulty: number, value: number) => {
    setDifficultyDistribution(prev => ({
      ...prev,
      [difficulty]: Math.max(0, Math.min(100, value)),
    }));
  };

  const normalizeDistribution = () => {
    const total = Object.values(difficultyDistribution).reduce((sum, val) => sum + val, 0);
    if (total === 0) {
      // Reset to default if all are zero
      setDifficultyDistribution({
        1: 20,
        2: 20,
        3: 30,
        4: 20,
        5: 10,
      });
    } else if (total !== 100) {
      // Normalize to 100%
      const normalized = Object.entries(difficultyDistribution).reduce((acc, [key, val]) => {
        acc[parseInt(key)] = Math.round((val / total) * 100);
        return acc;
      }, {} as Record<number, number>);
      setDifficultyDistribution(normalized);
    }
  };

  const handleGenerate = () => {
    if (selectedCategories.length === 0) {
      alert('Please select at least one category');
      return;
    }

    if (totalQuestions < 1 || totalQuestions > 100) {
      alert('Please enter a valid number of questions (1-100)');
      return;
    }

    normalizeDistribution();

    // Filter questions by selected categories with AND/OR logic
    const availableQuestions = questions.filter(q => {
      const questionCategories = q.categories || [q.category, q.secondaryCategory].filter(Boolean) as string[];
      
      if (matchMode === 'any') {
        // OR logic: Include if question has ANY of the selected categories
        return questionCategories.some(cat => selectedCategories.includes(cat));
      } else {
        // ALL logic: Include if question has ALL selected categories
        return selectedCategories.every(cat => questionCategories.includes(cat));
      }
    });

    if (availableQuestions.length === 0) {
      alert('No questions available in selected categories');
      return;
    }

    if (availableQuestions.length < totalQuestions) {
      if (!confirm(`Only ${availableQuestions.length} questions available. Select all of them?`)) {
        return;
      }
    }

    // Calculate how many questions of each difficulty we need
    const total = Object.values(difficultyDistribution).reduce((sum, val) => sum + val, 0);
    const difficultyTargets = Object.entries(difficultyDistribution).reduce((acc, [key, val]) => {
      acc[parseInt(key)] = Math.round((val / total) * Math.min(totalQuestions, availableQuestions.length));
      return acc;
    }, {} as Record<number, number>);

    // Group questions by difficulty
    const questionsByDifficulty = availableQuestions.reduce((acc, q) => {
      if (!acc[q.difficulty]) acc[q.difficulty] = [];
      acc[q.difficulty].push(q);
      return acc;
    }, {} as Record<number, Question[]>);

    // Shuffle array helper
    const shuffle = <T,>(array: T[]): T[] => {
      const shuffled = [...array];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      return shuffled;
    };

    // Select questions based on difficulty distribution
    const selected: Question[] = [];
    const remaining: Question[] = [];

    // First pass: try to get target count for each difficulty
    for (const [difficulty, target] of Object.entries(difficultyTargets)) {
      const available = questionsByDifficulty[parseInt(difficulty)] || [];
      const shuffled = shuffle(available);
      const toSelect = Math.min(target, shuffled.length);
      selected.push(...shuffled.slice(0, toSelect));
      remaining.push(...shuffled.slice(toSelect));
    }

    // Second pass: if we don't have enough, fill from remaining
    if (selected.length < totalQuestions && remaining.length > 0) {
      const shuffledRemaining = shuffle(remaining);
      selected.push(...shuffledRemaining.slice(0, totalQuestions - selected.length));
    }

    // Final shuffle of selected questions
    const finalSelected = shuffle(selected.slice(0, Math.min(totalQuestions, selected.length)));

    onSelect(finalSelected.map(q => q.id));
    onClose();
  };

  const distributionTotal = Object.values(difficultyDistribution).reduce((sum, val) => sum + val, 0);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content random-quiz-modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>🎲 Random Quiz Generator</h2>
          <button onClick={onClose} className="btn-close">×</button>
        </div>

        <div className="modal-body">
          <div className="form-section">
            <h3>Select Topics</h3>
            <div className="categories-selection">
              <div className="category-checkbox">
                <label>
                  <input
                    type="checkbox"
                    checked={allCategoriesSelected}
                    onChange={toggleAllCategories}
                  />
                  <strong>All Categories</strong>
                </label>
              </div>
              <div className="categories-grid">
                {categories.map(category => {
                  const count = questions.filter(q => {
                    const qCats = q.categories || [q.category, q.secondaryCategory].filter(Boolean) as string[];
                    return qCats.includes(category);
                  }).length;
                  return (
                    <div key={category} className="category-checkbox">
                      <label>
                        <input
                          type="checkbox"
                          checked={selectedCategories.includes(category)}
                          onChange={() => toggleCategory(category)}
                        />
                        {category} <span className="count">({count})</span>
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="form-section match-mode-section">
            <h3>Category Match Mode</h3>
            <div className="match-mode-options">
              <label className="match-mode-option">
                <input
                  type="radio"
                  name="matchMode"
                  value="any"
                  checked={matchMode === 'any'}
                  onChange={() => setMatchMode('any')}
                />
                <div className="match-mode-label">
                  <strong>Any (OR)</strong>
                  <span className="match-mode-desc">Include questions with ANY selected category</span>
                  <span className="match-mode-example">Example: Select "Physics" → includes [Physics], [Physics + History]</span>
                </div>
              </label>
              <label className="match-mode-option">
                <input
                  type="radio"
                  name="matchMode"
                  value="all"
                  checked={matchMode === 'all'}
                  onChange={() => setMatchMode('all')}
                />
                <div className="match-mode-label">
                  <strong>All (AND)</strong>
                  <span className="match-mode-desc">Only questions with ALL selected categories</span>
                  <span className="match-mode-example">Example: Select "Physics" + "History" → only [Physics + History]</span>
                </div>
              </label>
            </div>
          </div>

          <div className="form-section">
            <h3>Total Questions</h3>
            <div className="total-questions-input">
              <input
                type="number"
                min="1"
                max="100"
                value={totalQuestions}
                onChange={(e) => setTotalQuestions(parseInt(e.target.value) || 0)}
              />
              <span className="help-text">
                {selectedCategories.length > 0 && (
                  <>Available: {questions.filter(q => {
                    const questionCategories = q.categories || [q.category, q.secondaryCategory].filter(Boolean) as string[];
                    if (matchMode === 'any') {
                      return questionCategories.some(cat => selectedCategories.includes(cat));
                    } else {
                      return selectedCategories.every(cat => questionCategories.includes(cat));
                    }
                  }).length}</>
                )}
              </span>
            </div>
          </div>

          <div className="form-section">
            <h3>Difficulty Distribution (%)</h3>
            <div className="distribution-info">
              <span>Total: {distributionTotal}%</span>
              {distributionTotal !== 100 && (
                <button onClick={normalizeDistribution} className="btn-small btn-secondary">
                  Normalize to 100%
                </button>
              )}
            </div>
            <div className="difficulty-sliders">
              {[1, 2, 3, 4, 5].map(difficulty => (
                <div key={difficulty} className="difficulty-slider">
                  <label>{difficultyLabels[difficulty]}</label>
                  <div className="slider-container">
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={difficultyDistribution[difficulty]}
                      onChange={(e) => handleDifficultyChange(difficulty, parseInt(e.target.value))}
                      className={`difficulty-${difficulty}`}
                    />
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={difficultyDistribution[difficulty]}
                      onChange={(e) => handleDifficultyChange(difficulty, parseInt(e.target.value))}
                      onBlur={normalizeDistribution}
                      className="percentage-input"
                    />
                    <span>%</span>
                  </div>
                  <div className="estimated-count">
                    ≈ {Math.round((difficultyDistribution[difficulty] / Math.max(distributionTotal, 1)) * totalQuestions)} questions
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="preset-buttons">
            <h4>Quick Presets:</h4>
            <div className="presets">
              <button
                onClick={() => setDifficultyDistribution({ 1: 20, 2: 20, 3: 30, 4: 20, 5: 10 })}
                className="btn-secondary btn-small"
              >
                Balanced
              </button>
              <button
                onClick={() => setDifficultyDistribution({ 1: 30, 2: 30, 3: 30, 4: 10, 5: 0 })}
                className="btn-secondary btn-small"
              >
                Easy
              </button>
              <button
                onClick={() => setDifficultyDistribution({ 1: 10, 2: 20, 3: 30, 4: 30, 5: 10 })}
                className="btn-secondary btn-small"
              >
                Medium
              </button>
              <button
                onClick={() => setDifficultyDistribution({ 1: 0, 2: 10, 3: 20, 4: 40, 5: 30 })}
                className="btn-secondary btn-small"
              >
                Hard
              </button>
              <button
                onClick={() => setDifficultyDistribution({ 1: 20, 2: 20, 3: 20, 4: 20, 5: 20 })}
                className="btn-secondary btn-small"
              >
                Even Mix
              </button>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn-secondary">
            Cancel
          </button>
          <button onClick={handleGenerate} className="btn-primary">
            Generate Quiz
          </button>
        </div>
      </div>
    </div>
  );
}
