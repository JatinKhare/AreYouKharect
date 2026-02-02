const API_BASE = '/api';

export interface Question {
  id: string;
  category: string;
  secondaryCategory?: string | null;
  difficulty: number;
  type: 'mcq' | 'short';
  promptText: string;
  imagePath?: string | null;
  hint1?: string | null;
  hint2?: string | null;
  correctAnswer?: string | null;
  answerText?: string | null;
  answerImagePath?: string | null;
  createdAt: number;
  updatedAt: number;
  timesUsed: number;
  options?: QuestionOption[];
  categories?: string[];
  notesCount?: number;
}

export interface QuestionOption {
  id: string;
  questionId: string;
  label: string;
  text: string;
  sortOrder: number;
}

export interface Session {
  id: string;
  title: string;
  mode: 'individual' | 'team';
  archived: number;
  createdAt: number;
}

export interface SessionPlayer {
  id: string;
  sessionId: string;
  name: string;
  createdAt: number;
  score?: number;
}

export interface ScoreEvent {
  id: string;
  sessionId: string;
  playerId: string;
  questionId?: string | null;
  delta: number;
  reason?: string | null;
  createdAt: number;
  playerName?: string;
  questionPrompt?: string | null;
}

// Questions API
export const questionsApi = {
  getAll: async (filters?: {
    search?: string;
    category?: string;
    difficulty?: string;
    type?: string;
    hasImage?: string;
    sort?: string;
  }): Promise<Question[]> => {
    const params = new URLSearchParams();
    if (filters) {
      Object.entries(filters).forEach(([key, value]) => {
        if (value) params.append(key, value);
      });
    }
    const res = await fetch(`${API_BASE}/questions?${params}`);
    if (!res.ok) throw new Error('Failed to fetch questions');
    return res.json();
  },

  getById: async (id: string): Promise<Question> => {
    const res = await fetch(`${API_BASE}/questions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch question');
    return res.json();
  },

  create: async (data: Partial<Question>): Promise<Question> => {
    const res = await fetch(`${API_BASE}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create question');
    return res.json();
  },

  update: async (id: string, data: Partial<Question>): Promise<Question> => {
    const res = await fetch(`${API_BASE}/questions/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to update question');
    return res.json();
  },

  delete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/questions/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete question');
  },

  duplicate: async (id: string): Promise<Question> => {
    const res = await fetch(`${API_BASE}/questions/${id}/duplicate`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to duplicate question');
    return res.json();
  },

  getNotes: async (id: string): Promise<Array<{ sessionTitle: string; notes: string; askedAt: number }>> => {
    const res = await fetch(`${API_BASE}/questions/${id}/notes`);
    if (!res.ok) throw new Error('Failed to fetch question notes');
    return res.json();
  },

  acknowledgeNote: async (id: string, timestamp: number): Promise<void> => {
    const res = await fetch(`${API_BASE}/questions/${id}/notes/${timestamp}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to acknowledge note');
  },

  getCategories: async (): Promise<string[]> => {
    const res = await fetch(`${API_BASE}/questions/categories`);
    if (!res.ok) throw new Error('Failed to fetch categories');
    return res.json();
  },
};

// Upload API
export const uploadApi = {
  uploadImage: async (file: File): Promise<{ imagePath: string }> => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      body: formData,
    });
    if (!res.ok) throw new Error('Failed to upload image');
    return res.json();
  },
};

// Sessions API
export const sessionsApi = {
  getAll: async (): Promise<Session[]> => {
    const res = await fetch(`${API_BASE}/sessions`);
    if (!res.ok) throw new Error('Failed to fetch sessions');
    return res.json();
  },

  getById: async (id: string): Promise<{
    session: Session;
    players: SessionPlayer[];
    scoreboard: SessionPlayer[];
    recentEvents: ScoreEvent[];
    selectedQuestions: any[];
  }> => {
    const res = await fetch(`${API_BASE}/sessions/${id}`);
    if (!res.ok) throw new Error('Failed to fetch session');
    return res.json();
  },

  create: async (data: {
    title: string;
    mode: 'individual' | 'team';
    players: string[];
    selectedQuestions?: string[];
  }): Promise<Session> => {
    const res = await fetch(`${API_BASE}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Failed to create session');
    return res.json();
  },

  delete: async (id: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${id}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to delete session');
  },

  selectQuestion: async (sessionId: string, questionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/select-question`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    });
    if (!res.ok) throw new Error('Failed to select question');
  },

  markAsked: async (sessionId: string, questionId: string, notes?: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/mark-asked`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, notes }),
    });
    if (!res.ok) throw new Error('Failed to mark question as asked');
  },

  unmarkAsked: async (sessionId: string, questionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/unmark-asked`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    });
    if (!res.ok) throw new Error('Failed to unmark question as asked');
  },

  addScore: async (
    sessionId: string,
    playerId: string,
    delta: number,
    reason?: string,
    questionId?: string
  ): Promise<ScoreEvent> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/score`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ playerId, delta, reason, questionId }),
    });
    if (!res.ok) throw new Error('Failed to add score');
    return res.json();
  },

  undoLast: async (sessionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/undo-last`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to undo last event');
  },

  getScoreboard: async (sessionId: string): Promise<SessionPlayer[]> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/scoreboard`);
    if (!res.ok) throw new Error('Failed to fetch scoreboard');
    return res.json();
  },

  getEvents: async (sessionId: string, limit?: number): Promise<ScoreEvent[]> => {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/events?${params}`);
    if (!res.ok) throw new Error('Failed to fetch events');
    return res.json();
  },

  getAllArchived: async (): Promise<Session[]> => {
    const res = await fetch(`${API_BASE}/sessions/archived/list`);
    if (!res.ok) throw new Error('Failed to fetch archived sessions');
    return res.json();
  },

  archive: async (sessionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/archive`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to archive session');
  },

  unarchive: async (sessionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/unarchive`, {
      method: 'POST',
    });
    if (!res.ok) throw new Error('Failed to unarchive session');
  },

  duplicate: async (sessionId: string, title: string, players: string[]): Promise<Session> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/duplicate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, players }),
    });
    if (!res.ok) throw new Error('Failed to duplicate session');
    return res.json();
  },

  addQuestion: async (sessionId: string, questionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/questions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId }),
    });
    if (!res.ok) throw new Error('Failed to add question to session');
  },

  removeQuestion: async (sessionId: string, sessionQuestionId: string): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/questions/${sessionQuestionId}`, {
      method: 'DELETE',
    });
    if (!res.ok) throw new Error('Failed to remove question from session');
  },

  reorderQuestions: async (sessionId: string, questionOrders: { id: string; sortOrder: number }[]): Promise<void> => {
    const res = await fetch(`${API_BASE}/sessions/${sessionId}/questions/reorder`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionOrders }),
    });
    if (!res.ok) throw new Error('Failed to reorder questions');
  },
};
