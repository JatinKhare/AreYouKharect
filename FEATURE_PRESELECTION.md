# Question Pre-Selection Feature

## Overview

You can now select questions **before** starting a quiz session! This allows you to prepare your quiz in advance and navigate through questions in a structured way during the session.

## What's New

### 1. Two-Step Session Creation

**Step 1: Session Details**
- Enter session title
- Choose mode (Individuals/Teams)
- Add players/teams
- Click "Next: Select Questions"

**Step 2: Question Selection** (NEW!)
- Browse all questions from your bank
- Filter by category, difficulty, type
- Search for specific questions
- Click to select/deselect questions
- Reorder selected questions with ↑ ↓ arrows
- See your selection list on the right side
- Click "Start Session" when ready

### 2. Enhanced Host Dashboard

When hosting a session with pre-selected questions:

**Question Navigation Bar** (NEW!)
- Shows all pre-selected questions as clickable buttons
- Current question is highlighted in blue
- Asked questions are marked with green checkmark (✓)
- Click any question to jump to it instantly

**Question Panel Updates**
- Shows "Question X of Y" counter
- Previous/Next buttons for easy navigation
- "Mark as Asked & Move to Next" automatically advances
- Can still "Pick Question" from bank at any time

**Visual Indicators**
- 🔵 Blue = Current question
- ✅ Green with checkmark = Already asked
- ⚪ Gray = Not yet asked

### 3. Flexible Workflow

You can now work in multiple ways:

**Option A: Pre-plan Everything**
1. Select all questions during session creation
2. Order them logically
3. Navigate through them sequentially during quiz
4. Perfect for structured quizzes with specific question order

**Option B: Hybrid Approach**
1. Pre-select some key questions
2. Navigate through them during quiz
3. Still pick additional questions from bank on-the-fly
4. Great for semi-structured quizzes

**Option C: Fully Dynamic** (Original behavior still works!)
1. Don't select any questions during creation
2. Pick all questions during the quiz from the bank
3. Perfect for spontaneous quizzes

## How It Works

### Database Changes
- Modified `session_questions` table to support pre-selection
- Added `sortOrder` field to maintain question sequence
- Made `askedAt` optional (null until marked as asked)

### API Updates
- `POST /api/sessions` now accepts optional `selectedQuestions` array
- `GET /api/sessions/:id` returns `selectedQuestions` with full question details
- Marking a question as asked updates existing record if it was pre-selected

### UI/UX Improvements
- Step indicator shows progress through session creation
- Question selection interface with dual panels
- Live reordering with visual feedback
- Smart navigation that auto-advances after marking asked
- Persistent state across page refreshes

## Usage Example

### Creating a Themed Quiz

1. **Create Session**
   ```
   Title: "Science Quiz Night"
   Mode: Teams
   Teams: Alpha, Beta, Gamma
   ```

2. **Select Questions**
   - Filter by Category: "Science"
   - Select 10 questions about physics, chemistry, biology
   - Reorder them: Easy → Medium → Hard
   - Start Session

3. **Host the Quiz**
   - First question loads automatically
   - Ask the question to teams
   - Award points
   - Click "Mark as Asked & Move to Next"
   - Automatically moves to question 2
   - Continue through all 10 questions
   - Export results at the end

## Benefits

✅ **Better Preparation**: Plan your quiz structure in advance

✅ **Smooth Flow**: No hunting for questions during the quiz

✅ **Progress Tracking**: See which questions you've covered

✅ **Flexibility**: Mix pre-selected and on-the-fly questions

✅ **Reusability**: Same question bank, different session orders

✅ **Time Saving**: Less time managing, more time quizzing

## Technical Notes

- Questions are stored in order with `sortOrder` index
- Marking as asked doesn't change the order
- Can navigate back to previous questions
- Manual question picking still works alongside pre-selection
- All existing sessions continue to work normally

## Future Enhancements

Potential additions based on this foundation:
- Save question lists as templates
- Duplicate session with same questions
- Auto-scoring for MCQ questions
- Timer per question
- Question categories/rounds
- Randomize question order option

---

**Everything is backward compatible!** Old sessions and existing workflows work exactly as before.
