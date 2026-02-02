import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { questionsApi, uploadApi, Question, QuestionOption } from '../api';
import './QuestionForm.css';

const difficultyLabels: Record<number, string> = {
  1: 'Very Easy',
  2: 'Easy',
  3: 'Medium',
  4: 'Hard',
  5: 'Very Hard',
};

export default function QuestionForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const isEdit = !!id;

  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [category, setCategory] = useState('');
  const [categories, setCategories] = useState<string[]>([]);
  const [questionCategories, setQuestionCategories] = useState<string[]>([]);
  const [categoryInput, setCategoryInput] = useState('');
  const [showCategorySuggestions, setShowCategorySuggestions] = useState(false);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [secondaryCategory, setSecondaryCategory] = useState('');
  const [showNewSecondaryCategory, setShowNewSecondaryCategory] = useState(false);
  const [newSecondaryCategoryInput, setNewSecondaryCategoryInput] = useState('');
  const [difficulty, setDifficulty] = useState(3);
  const [type, setType] = useState<'mcq' | 'short'>('mcq');
  const [promptText, setPromptText] = useState('');
  const [imagePath, setImagePath] = useState<string | null>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [hint1, setHint1] = useState('');
  const [hint2, setHint2] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState('');
  const [answerText, setAnswerText] = useState('');
  const [answerImagePath, setAnswerImagePath] = useState<string | null>(null);
  const [answerImageUploading, setAnswerImageUploading] = useState(false);
  const [options, setOptions] = useState<Omit<QuestionOption, 'id' | 'questionId'>[]>([
    { label: 'A', text: '', sortOrder: 0 },
    { label: 'B', text: '', sortOrder: 1 },
    { label: 'C', text: '', sortOrder: 2 },
    { label: 'D', text: '', sortOrder: 3 },
  ]);

  useEffect(() => {
    loadCategories();
    if (isEdit && id) {
      loadQuestion(id);
    } else {
      // Creating NEW question - clear all state
      setQuestionCategories([]);
      setPromptText('');
      setImagePath(null);
      setHint1('');
      setHint2('');
      setCorrectAnswer('');
      setAnswerText('');
      setAnswerImagePath(null);
      setOptions([
        { label: 'A', text: '', sortOrder: 0 },
        { label: 'B', text: '', sortOrder: 1 },
        { label: 'C', text: '', sortOrder: 2 },
        { label: 'D', text: '', sortOrder: 3 },
      ]);
    }
  }, [id, isEdit]);

  const loadCategories = async () => {
    try {
      const cats = await questionsApi.getCategories();
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load categories:', err);
    }
  };

  const loadQuestion = async (questionId: string) => {
    try {
      setLoading(true);
      const question = await questionsApi.getById(questionId);
      setCategory(question.category);
      
      // Load categories from the question
      if (question.categories && question.categories.length > 0) {
        setQuestionCategories(question.categories);
      } else {
        // Fallback to old system
        setQuestionCategories([question.category]);
      }
      
      setDifficulty(question.difficulty);
      setType(question.type);
      setPromptText(question.promptText);
      setImagePath(question.imagePath || null);
      setHint1(question.hint1 || '');
      setHint2(question.hint2 || '');
      setCorrectAnswer(question.correctAnswer || '');
      setAnswerText(question.answerText || '');
      setAnswerImagePath(question.answerImagePath || null);
      if (question.options && question.options.length > 0) {
        setOptions(question.options.map(o => ({ label: o.label, text: o.text, sortOrder: o.sortOrder })));
      }
    } catch (err) {
      setError('Failed to load question');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageUploading(true);
      const result = await uploadApi.uploadImage(file);
      setImagePath(result.imagePath);
    } catch (err) {
      alert('Failed to upload image');
      console.error(err);
    } finally {
      setImageUploading(false);
    }
  };

  const handleImageFromBlob = async (blob: Blob) => {
    try {
      setImageUploading(true);
      const file = new File([blob], 'pasted-image.png', { type: blob.type });
      const result = await uploadApi.uploadImage(file);
      setImagePath(result.imagePath);
    } catch (err) {
      alert('Failed to upload pasted image');
      console.error(err);
    } finally {
      setImageUploading(false);
    }
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          await handleImageFromBlob(blob);
        }
        break;
      }
    }
  };

  const handleAnswerImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setAnswerImageUploading(true);
      const result = await uploadApi.uploadImage(file);
      setAnswerImagePath(result.imagePath);
    } catch (err) {
      alert('Failed to upload answer image');
      console.error(err);
    } finally {
      setAnswerImageUploading(false);
    }
  };

  const handleAnswerImageFromBlob = async (blob: Blob) => {
    try {
      setAnswerImageUploading(true);
      const file = new File([blob], 'answer-pasted-image.png', { type: blob.type });
      const result = await uploadApi.uploadImage(file);
      setAnswerImagePath(result.imagePath);
    } catch (err) {
      alert('Failed to upload pasted answer image');
      console.error(err);
    } finally {
      setAnswerImageUploading(false);
    }
  };

  const handleAnswerPaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (item.type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = item.getAsFile();
        if (blob) {
          await handleAnswerImageFromBlob(blob);
        }
        break;
      }
    }
  };

  const handleOptionChange = (index: number, text: string) => {
    const newOptions = [...options];
    newOptions[index].text = text;
    setOptions(newOptions);
  };

  const addOption = () => {
    const nextLabel = String.fromCharCode(65 + options.length);
    setOptions([...options, { label: nextLabel, text: '', sortOrder: options.length }]);
  };

  const removeOption = (index: number) => {
    if (options.length <= 2) {
      alert('Must have at least 2 options');
      return;
    }
    setOptions(options.filter((_, i) => i !== index));
  };

  const handleAddCategory = () => {
    const cat = categoryInput.trim();
    if (!cat) return;
    
    if (questionCategories.includes(cat)) {
      alert('Category already added');
      return;
    }
    
    setQuestionCategories([...questionCategories, cat]);
    setCategoryInput('');
    setShowCategorySuggestions(false);
  };

  const handleCategoryInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddCategory();
    } else if (e.key === 'Escape') {
      setShowCategorySuggestions(false);
    }
  };

  const handleSelectSuggestion = (cat: string) => {
    setCategoryInput(cat);
    setShowCategorySuggestions(false);
    // Immediately add it
    if (!questionCategories.includes(cat)) {
      setQuestionCategories([...questionCategories, cat]);
      setCategoryInput('');
    }
  };

  const availableCategorySuggestions = categories
    .filter(cat => !questionCategories.includes(cat))
    .filter(cat => cat.toLowerCase().includes(categoryInput.toLowerCase()));


  const handleRemoveCategory = (cat: string) => {
    if (questionCategories.length <= 1) {
      alert('Must have at least one category');
      return;
    }
    setQuestionCategories(questionCategories.filter(c => c !== cat));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (questionCategories.length === 0 || !promptText.trim()) {
      alert('At least one category and prompt are required');
      return;
    }

    if (type === 'mcq' && options.some(o => !o.text.trim())) {
      alert('All options must have text');
      return;
    }

    try {
      setSaving(true);
      const data: any = {
        category: questionCategories[0],
        categories: questionCategories,
        difficulty,
        type,
        promptText: promptText.trim(),
        imagePath,
        hint1: hint1.trim() || null,
        hint2: hint2.trim() || null,
        correctAnswer: correctAnswer.trim() || null,
        answerText: answerText.trim() || null,
        answerImagePath: answerImagePath || null,
      };

      if (type === 'mcq') {
        data.options = options;
      }

      if (isEdit && id) {
        await questionsApi.update(id, data);
      } else {
        await questionsApi.create(data);
      }

      navigate('/bank');
    } catch (err) {
      alert('Failed to save question');
      console.error('Save error:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="loading">Loading question...</div>;
  }

  return (
    <div className="question-form-page">
      <div className="page-header">
        <h1>{isEdit ? 'Edit Question' : 'New Question'}</h1>
      </div>

      {error && <div className="error">{error}</div>}

      <form onSubmit={handleSubmit} className="question-form">
        <div className="form-section">
          <div className="form-group">
            <label>Categories * (add multiple)</label>
            <div className="categories-tags">
              {questionCategories.map((cat) => (
                <div key={cat} className="category-tag">
                  <span>{cat}</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      handleRemoveCategory(cat);
                    }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                    }}
                    className="tag-remove"
                    title={`Remove ${cat}`}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="category-add-input">
              <div className="category-input-wrapper">
                <input
                  type="text"
                  value={categoryInput}
                  onChange={(e) => {
                    setCategoryInput(e.target.value);
                    setShowCategorySuggestions(e.target.value.length > 0);
                  }}
                  onKeyDown={handleCategoryInputKeyDown}
                  onFocus={() => setShowCategorySuggestions(categoryInput.length > 0)}
                  onBlur={() => setTimeout(() => setShowCategorySuggestions(false), 200)}
                  placeholder="Type or select a category..."
                />
                {showCategorySuggestions && availableCategorySuggestions.length > 0 && (
                  <div className="category-suggestions">
                    {availableCategorySuggestions.map(cat => (
                      <div
                        key={cat}
                        className="category-suggestion-item"
                        onClick={() => handleSelectSuggestion(cat)}
                      >
                        {cat}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={handleAddCategory}
                className="btn-secondary btn-small"
                disabled={!categoryInput.trim()}
              >
                Add
              </button>
            </div>
            <p className="help-text">Type to add new or select from existing. Press Enter or click Add. Click × to remove.</p>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Difficulty *</label>
              <select value={difficulty} onChange={(e) => setDifficulty(parseInt(e.target.value))} required>
                {[1, 2, 3, 4, 5].map(d => (
                  <option key={d} value={d}>{difficultyLabels[d]}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Type *</label>
              <select value={type} onChange={(e) => setType(e.target.value as 'mcq' | 'short')} required>
                <option value="mcq">Multiple Choice (MCQ)</option>
                <option value="short">Short Answer</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <div className="form-group">
            <label>Question Prompt *</label>
            <textarea
              value={promptText}
              onChange={(e) => setPromptText(e.target.value)}
              rows={4}
              required
            />
          </div>

          <div className="form-group">
            <label>Image (optional)</label>
            {imagePath && (
              <div className="image-preview">
                <img src={imagePath} alt="Question" />
                <button type="button" onClick={() => setImagePath(null)} className="btn-danger btn-small">
                  Remove
                </button>
              </div>
            )}
            {!imagePath && (
              <div className="image-upload-area">
                <div 
                  className="paste-area"
                  onPaste={handlePaste}
                  contentEditable={false}
                  tabIndex={0}
                >
                  <p className="paste-instruction">📋 Click here and paste (Ctrl+V / Cmd+V) an image</p>
                  <p className="paste-hint">Or use the file upload below</p>
                </div>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  disabled={imageUploading}
                />
              </div>
            )}
            {imageUploading && <span className="uploading-text">Uploading...</span>}
          </div>
        </div>

        {type === 'mcq' && (
          <div className="form-section">
            <label>Options *</label>
            {options.map((option, index) => (
              <div key={index} className="option-row">
                <span className="option-label">{option.label}</span>
                <input
                  type="text"
                  value={option.text}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Option ${option.label}`}
                  required
                />
                {options.length > 2 && (
                  <button type="button" onClick={() => removeOption(index)} className="btn-danger btn-small">
                    Remove
                  </button>
                )}
              </div>
            ))}
            <button type="button" onClick={addOption} className="btn-secondary btn-small">
              Add Option
            </button>
          </div>
        )}

        <div className="form-section">
          <details>
            <summary>Hints & Answer (optional)</summary>
            <div className="form-group">
              <label>Hint 1</label>
              <input type="text" value={hint1} onChange={(e) => setHint1(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Hint 2</label>
              <input type="text" value={hint2} onChange={(e) => setHint2(e.target.value)} />
            </div>
            <div className="form-group">
              <label>Correct Answer (short reference)</label>
              <input type="text" value={correctAnswer} onChange={(e) => setCorrectAnswer(e.target.value)} placeholder="e.g., A, or H2O" />
            </div>
            <div className="form-group">
              <label>Answer Explanation (detailed)</label>
              <textarea 
                value={answerText} 
                onChange={(e) => setAnswerText(e.target.value)} 
                rows={4}
                placeholder="Detailed explanation of the answer..."
              />
            </div>
            <div className="form-group">
              <label>Answer Image (optional)</label>
              {answerImagePath && (
                <div className="image-preview">
                  <img src={answerImagePath} alt="Answer" />
                  <button type="button" onClick={() => setAnswerImagePath(null)} className="btn-danger btn-small">
                    Remove
                  </button>
                </div>
              )}
              {!answerImagePath && (
                <div className="image-upload-area">
                  <div 
                    className="paste-area"
                    onPaste={handleAnswerPaste}
                    contentEditable={false}
                    tabIndex={0}
                  >
                    <p className="paste-instruction">📋 Click here and paste (Ctrl+V / Cmd+V) an answer image</p>
                    <p className="paste-hint">Or use the file upload below</p>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleAnswerImageUpload}
                    disabled={answerImageUploading}
                  />
                </div>
              )}
              {answerImageUploading && <span className="uploading-text">Uploading...</span>}
            </div>
          </details>
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? 'Saving...' : 'Save Question'}
          </button>
          <button type="button" onClick={() => navigate('/bank')} className="btn-secondary">
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
