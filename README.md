# AreYouKharect?

**Think fast. Be Kharect.**

A local-first web application for managing quiz question banks and hosting live quiz sessions with manual scoring. Built with a monorepo architecture featuring Node.js/Express backend and React frontend.

## Features

### Question Bank
- Create, edit, duplicate, and delete questions
- Support for Multiple Choice (MCQ) and Short Answer questions
- Rich question metadata: category, difficulty (1-5), type
- Optional image uploads
- Optional hints (2 per question)
- Advanced filtering: search, category, difficulty, type, has image
- Sorting: newest, most used, difficulty
- Auto-complete for categories based on existing questions

### Live Sessions
- Create sessions for Individuals or Teams
- Add multiple players/teams to each session
- Host dashboard with dedicated panels:
  - **Question Panel**: Pick questions from bank, display with images/options, reveal hints, mark as asked
  - **Scoreboard Panel**: Real-time scoring with quick buttons (+10, +5, -5, -10) and custom amounts
  - **Buzzer Panel**: Placeholder for future real-time buzzer functionality
- Score history tracking with timestamps
- Undo last score change
- Export session data as CSV (summary + event log)

### Data Persistence
- All data stored locally in SQLite database
- No external dependencies or cloud services
- Persistent across application restarts
- Database located at `server/data/quizhost.db`

## Tech Stack

### Server (`/server`)
- Node.js + Express
- TypeScript
- SQLite with better-sqlite3
- Multer for image uploads
- REST API architecture (ready for Socket.IO extension)

### Client (`/client`)
- React 18
- TypeScript
- Vite
- React Router v6
- CSS modules for styling

## Prerequisites

- Node.js 18+ and npm
- Git (optional)

## Installation

1. Clone or download this repository:

```bash
cd quizzing_jk
```

2. Install all dependencies (root, server, and client):

```bash
npm run install:all
```

This command installs dependencies for:
- Root workspace (concurrently for running both servers)
- Server (Express, SQLite, etc.)
- Client (React, Vite, etc.)

## Running the Application

### Start Both Server and Client

From the root directory:

```bash
npm run dev
```

This starts:
- **Server**: http://localhost:3000 (API)
- **Client**: http://localhost:5173 (Web UI)

The client automatically proxies API requests to the server.

### Access the Application

Open your browser and navigate to:

```
http://localhost:5173
```

### Run Server Only

```bash
npm run dev:server
```

### Run Client Only

```bash
npm run dev:client
```

## Seeding Sample Data

To populate the database with 5 sample questions:

```bash
npm run seed
```

Sample questions include:
- Science: Chemical symbols, speed of light
- History: World War II
- Geography: Capital cities
- Literature: Famous authors

## Project Structure

```
quizzing_jk/
├── package.json              # Root workspace config
├── README.md                 # This file
├── .gitignore
│
├── server/                   # Backend application
│   ├── package.json
│   ├── tsconfig.json
│   ├── data/                 # SQLite database location
│   │   └── quizhost.db       # Created on first run
│   ├── uploads/              # Uploaded images stored here
│   └── src/
│       ├── index.ts          # Server entry point
│       ├── seed.ts           # Database seed script
│       ├── types.ts          # TypeScript interfaces
│       ├── db/
│       │   └── index.ts      # Database setup & migrations
│       ├── services/
│       │   ├── questionService.ts
│       │   └── sessionService.ts
│       └── routes/
│           ├── questions.ts  # Question CRUD endpoints
│           ├── sessions.ts   # Session management endpoints
│           ├── export.ts     # CSV export endpoints
│           └── upload.ts     # Image upload endpoint
│
└── client/                   # Frontend application
    ├── package.json
    ├── tsconfig.json
    ├── vite.config.ts
    ├── index.html
    └── src/
        ├── main.tsx          # React entry point
        ├── App.tsx           # Main app component with routing
        ├── api.ts            # API client functions
        ├── index.css         # Global styles
        ├── components/
        │   ├── Layout.tsx
        │   ├── QuestionPanel.tsx
        │   ├── ScoreboardPanel.tsx
        │   ├── BuzzerPanel.tsx
        │   └── QuestionPickerModal.tsx
        └── pages/
            ├── QuestionBank.tsx
            ├── QuestionForm.tsx
            ├── SessionsList.tsx
            ├── SessionForm.tsx
            └── SessionHost.tsx
```

## Application Routes

### Client Routes

- `/` - Redirects to Question Bank
- `/bank` - Question Bank list with filters
- `/bank/new` - Create new question
- `/bank/:id/edit` - Edit existing question
- `/sessions` - Sessions list
- `/sessions/new` - Create new session
- `/sessions/:id` - Host dashboard for live session

### API Endpoints

**Questions:**
- `GET /api/questions` - List all questions (with filters)
- `GET /api/questions/:id` - Get single question
- `POST /api/questions` - Create question
- `PUT /api/questions/:id` - Update question
- `DELETE /api/questions/:id` - Delete question
- `POST /api/questions/:id/duplicate` - Duplicate question
- `GET /api/questions/categories` - Get all categories

**Sessions:**
- `GET /api/sessions` - List all sessions
- `POST /api/sessions` - Create session
- `GET /api/sessions/:id` - Get session details
- `POST /api/sessions/:id/select-question` - Select question for session
- `POST /api/sessions/:id/mark-asked` - Mark question as asked
- `POST /api/sessions/:id/score` - Add score event
- `POST /api/sessions/:id/undo-last` - Undo last score event
- `GET /api/sessions/:id/scoreboard` - Get current scoreboard
- `GET /api/sessions/:id/events` - Get score history

**Export:**
- `GET /api/sessions/:id/export/summary.csv` - Export summary CSV
- `GET /api/sessions/:id/export/events.csv` - Export events CSV

**Upload:**
- `POST /api/upload` - Upload image (multipart/form-data)

## Database Schema

The SQLite database includes the following tables:

- **questions** - Question content and metadata
- **question_options** - MCQ options (A, B, C, D, etc.)
- **sessions** - Quiz session metadata
- **session_players** - Players/teams in each session
- **session_questions** - Questions asked in sessions
- **score_events** - Individual scoring actions with timestamps

All tables use TEXT primary keys (nanoid) and include proper foreign key constraints with CASCADE deletes.

## Export CSV Files

### Summary CSV
Columns: Player Name, Final Score, Number of Events

### Events CSV
Columns: Timestamp, Player Name, Delta, Reason, Question ID, Question Prompt

Access exports via the Session Host dashboard or directly via API URLs.

## Future Enhancements

The application is architected to support the following additions without major refactoring:

### Real-Time Buzzer System
- Socket.IO integration ready
- BuzzerPanel component placeholder in place
- Session state designed to accommodate live events
- No database schema changes required

### Potential Features
- Player authentication
- Multiple quiz hosts
- Live spectator view
- Advanced analytics
- Question tagging system
- Timed questions
- Auto-scoring for MCQs

## Development

### Database Location

The SQLite database is created at:
```
server/data/quizhost.db
```

To reset the database, simply delete this file and restart the server.

### Image Uploads

Images are stored at:
```
server/uploads/
```

Images are served statically via Express at `/uploads/<filename>`.

## Troubleshooting

**Port already in use:**
- Server (3000) or Client (5173) port conflicts
- Stop other applications or change ports in:
  - `server/src/index.ts` (server port)
  - `client/vite.config.ts` (client port)

**Database errors:**
- Ensure `server/data/` directory is writable
- Delete `quizhost.db` to reset database

**Image upload fails:**
- Ensure `server/uploads/` directory is writable
- Check file size (5MB limit)
- Verify file type (images only)

**Build errors:**
- Run `npm run install:all` again
- Delete `node_modules` in root, server, and client
- Clear npm cache: `npm cache clean --force`

## License

This project is provided as-is for educational and personal use.

## Support

For issues or questions, please refer to the code comments and TypeScript types for detailed implementation guidance.
