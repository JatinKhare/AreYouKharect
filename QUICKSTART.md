# QuizHost - Quick Start Guide

## 🚀 Getting Started

Your QuizHost application is now set up and ready to use!

### Current Status
✅ Server running on: http://localhost:3000
✅ Client running on: http://localhost:5173
✅ Database seeded with 5 sample questions
✅ All dependencies installed

## 🎯 What You Can Do Now

### 1. Open the Application
Visit: **http://localhost:5173**

### 2. Explore the Question Bank
- Navigate to "Question Bank" (or just open the app - it's the default page)
- You'll see 5 pre-loaded sample questions
- Try filtering by category, difficulty, or type
- Search for specific questions

### 3. Create Your First Question
1. Click "Add Question" 
2. Fill in the form:
   - Category (e.g., Science, History, Geography)
   - Difficulty (1-5 scale)
   - Type (MCQ or Short Answer)
   - Question prompt
   - Optional: Upload an image
   - Optional: Add hints
   - For MCQ: Add options (A, B, C, D...)
3. Click "Save Question"

### 4. Start a Live Session
1. Click "Sessions" in the navigation
2. Click "New Session"
3. Enter a session title (e.g., "Friday Night Quiz")
4. Choose mode: Individuals or Teams
5. Add player/team names (press Enter after each name)
6. Click "Start Session"

### 5. Host the Quiz
Once in a session:
- **Left Panel**: Pick questions from your bank, reveal hints, mark as asked
- **Right Panel**: Keep score with quick buttons (+10, +5, -5, -10) or custom amounts
- **Bottom Panel**: Buzzer placeholder (coming soon!)
- Use "Undo Last" to reverse score changes
- Export CSV reports at any time

## 📝 Example Workflow

1. **Prepare Questions**
   - Add 10-20 questions to your bank
   - Organize by category and difficulty
   - Upload images for visual questions

2. **Create Session**
   - Set up teams/players before the quiz starts
   - Example: "Team Alpha", "Team Beta", "Team Gamma"

3. **Host Quiz**
   - Pick a question from the bank
   - Read it aloud or show on screen
   - Award points based on answers
   - Use hints if players are stuck
   - Mark questions as asked to track progress

4. **Export Results**
   - Export summary CSV for final scores
   - Export events CSV for detailed scoring history

## 🔧 Development Commands

From the root directory:

```bash
# Start both client and server
npm run dev

# Seed database with sample questions
npm run seed

# Install all dependencies
npm run install:all
```

## 📊 Database Location

Your SQLite database is stored at:
```
server/data/quizhost.db
```

To reset everything, just delete this file and restart the server.

## 🖼️ Uploaded Images

Images are stored at:
```
server/uploads/
```

## 🐛 Troubleshooting

**Server not starting?**
- Check if port 3000 is available
- Look for errors in the terminal

**Client not loading?**
- Check if port 5173 is available
- Make sure the server is running first

**Can't add questions?**
- Check browser console for errors
- Verify server is responding at http://localhost:3000/api/health

## 🎨 Future Enhancements Ready

The architecture is designed for:
- ✅ Socket.IO integration for real-time buzzers
- ✅ No database changes needed
- ✅ BuzzerPanel component placeholder in place
- ✅ Clean REST API that can coexist with WebSocket events

## 📚 Learn More

See the main README.md for:
- Complete API documentation
- Database schema details
- Architecture overview
- Deployment guidance

---

**Enjoy hosting your quizzes! 🎉**
