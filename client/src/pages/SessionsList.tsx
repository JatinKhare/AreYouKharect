import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { sessionsApi, Session } from '../api';
import DuplicateSessionModal from '../components/DuplicateSessionModal';
import './SessionsList.css';

export default function SessionsList() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<Session[]>([]);
  const [showArchived, setShowArchived] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [duplicateSession, setDuplicateSession] = useState<Session | null>(null);

  useEffect(() => {
    loadSessions();
  }, []);

  const loadSessions = async () => {
    try {
      setLoading(true);
      const [activeSessions, archived] = await Promise.all([
        sessionsApi.getAll(),
        sessionsApi.getAllArchived()
      ]);
      setSessions(activeSessions);
      setArchivedSessions(archived);
      setError('');
    } catch (err) {
      setError('Failed to load sessions');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString();
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await sessionsApi.delete(id);
      loadSessions(); // Reload the list
    } catch (err) {
      alert('Failed to delete session');
      console.error(err);
    }
  };

  const handleArchive = async (id: string, title: string) => {
    if (!confirm(`Archive "${title}"? It will be moved to the archived list.`)) {
      return;
    }

    try {
      await sessionsApi.archive(id);
      loadSessions();
    } catch (err) {
      alert('Failed to archive session');
      console.error(err);
    }
  };

  const handleUnarchive = async (id: string) => {
    try {
      await sessionsApi.unarchive(id);
      loadSessions();
    } catch (err) {
      alert('Failed to unarchive session');
      console.error(err);
    }
  };

  const handleDuplicate = (session: Session) => {
    setDuplicateSession(session);
  };

  return (
    <div className="sessions-list">
      <div className="page-header">
        <h1>Sessions</h1>
        <Link to="/sessions/new" className="btn-primary">
          New Session
        </Link>
      </div>

      {error && <div className="error">{error}</div>}

      {loading ? (
        <div className="loading">Loading sessions...</div>
      ) : (
        <>
          <div className="sessions-section">
            <h2>Active Sessions</h2>
            {sessions.length === 0 ? (
              <div className="empty-state">
                <p>No active sessions. Create your first session to get started!</p>
              </div>
            ) : (
              <div className="sessions-grid">
                {sessions.map(session => (
                  <div key={session.id} className="session-card">
                    <div className="session-header">
                      <h3>{session.title}</h3>
                      <div className="session-badges">
                        <span className="mode-badge">{session.mode === 'individual' ? 'Individuals' : 'Teams'}</span>
                      </div>
                    </div>
                    <div className="session-meta">
                      <p><strong>Created:</strong> {formatDate(session.createdAt)}</p>
                    </div>
                    <div className="session-actions">
                      <Link to={`/sessions/${session.id}`} className="btn-primary">
                        Resume
                      </Link>
                      <button 
                        onClick={() => handleDuplicate(session)} 
                        className="btn-secondary btn-small"
                      >
                        Duplicate
                      </button>
                      <button 
                        onClick={() => handleArchive(session.id, session.title)} 
                        className="btn-secondary btn-small"
                      >
                        Archive
                      </button>
                      <button 
                        onClick={() => handleDelete(session.id, session.title)} 
                        className="btn-danger btn-small"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {archivedSessions.length > 0 && (
            <div className="sessions-section archived-section">
              <div className="section-header">
                <h2>Archived Sessions ({archivedSessions.length})</h2>
                <button 
                  onClick={() => setShowArchived(!showArchived)} 
                  className="btn-secondary btn-small"
                >
                  {showArchived ? 'Hide' : 'Show'}
                </button>
              </div>
              
              {showArchived && (
                <div className="sessions-grid">
                  {archivedSessions.map(session => (
                    <div key={session.id} className="session-card archived">
                      <div className="session-header">
                        <h3>{session.title}</h3>
                        <div className="session-badges">
                          <span className="mode-badge">{session.mode === 'individual' ? 'Individuals' : 'Teams'}</span>
                          <span className="archived-badge">Archived</span>
                        </div>
                      </div>
                      <div className="session-meta">
                        <p><strong>Created:</strong> {formatDate(session.createdAt)}</p>
                      </div>
                      <div className="session-actions">
                        <Link to={`/sessions/${session.id}`} className="btn-primary">
                          View
                        </Link>
                        <button 
                          onClick={() => handleDuplicate(session)} 
                          className="btn-secondary btn-small"
                        >
                          Duplicate
                        </button>
                        <button 
                          onClick={() => handleUnarchive(session.id)} 
                          className="btn-secondary btn-small"
                        >
                          Unarchive
                        </button>
                        <button 
                          onClick={() => handleDelete(session.id, session.title)} 
                          className="btn-danger btn-small"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {duplicateSession && (
        <DuplicateSessionModal
          sessionId={duplicateSession.id}
          originalTitle={duplicateSession.title}
          originalMode={duplicateSession.mode}
          onClose={() => setDuplicateSession(null)}
          onSuccess={loadSessions}
        />
      )}
    </div>
  );
}
