import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

function MyClasses() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newClassName, setNewClassName] = useState('');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const loadClasses = () => {
    API.get('/class/my', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setClasses(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load classes');
        setLoading(false);
      });
  };

  useEffect(() => {
    loadClasses();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreating(true);
    setError('');
    try {
      await API.post('/class/create', { name: newClassName }, { headers: { Authorization: `Bearer ${token}` } });
      setNewClassName('');
      loadClasses();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create class');
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 1500);
  };

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <button className="db-nav-item" onClick={() => navigate('/teacher-dashboard')}>📊 Dashboard</button>
        <button className="db-nav-item db-nav-item--active">🏫 My Classes</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/attendance')}>📅 Attendance</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/live')}>🎥 Live Classes</button>
      </div>

      <div className="db-main">
        <div className="db-topbar">
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>My Classes</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
              Create classes and share join codes with your students.
            </p>
          </div>
        </div>

        <div className="db-card">
          <h3 style={{ margin: '0 0 12px', fontSize: 15 }}>Create a New Class</h3>
          <form onSubmit={handleCreateClass} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <input
              type="text"
              placeholder="e.g. Engineering Students"
              value={newClassName}
              onChange={(e) => setNewClassName(e.target.value)}
              className="db-input"
              style={{ flex: 1, minWidth: 200, marginBottom: 0 }}
              required
            />
            <button type="submit" disabled={creating} className="db-btn db-btn--primary">
              {creating ? 'Creating...' : '+ Create Class'}
            </button>
          </form>
          {error && <p style={{ color: '#E23F5C', fontSize: 13, marginTop: 10 }}>{error}</p>}
        </div>

        <h3 style={{ color: 'var(--navy)', fontSize: 16, margin: '24px 0 14px' }}>Your Classes</h3>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading...</p>
        ) : classes.length === 0 ? (
          <div className="db-card">
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>No classes yet — create one above to get started.</p>
          </div>
        ) : (
          classes.map((c) => (
            <div key={c._id} className="db-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div>
                <strong style={{ fontSize: 16 }}>{c.name}</strong>
                <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>
                  {c.studentCount} student{c.studentCount !== 1 ? 's' : ''} joined
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="db-badge db-badge--blue mono">{c.joinCode}</span>
                <button
                  onClick={() => handleCopy(c.joinCode)}
                  className="db-btn db-btn--ghost"
                  style={{ padding: '8px 14px', fontSize: 12 }}
                >
                  {copiedCode === c.joinCode ? 'Copied!' : 'Copy Code'}
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default MyClasses;