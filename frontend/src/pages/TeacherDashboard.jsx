import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

function TeacherDashboard() {
  const [quizzes, setQuizzes] = useState([]);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    API.get('/quiz/my', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setQuizzes(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load quizzes'));
  }, [navigate, token]);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const totalDuration = quizzes.reduce((sum, q) => sum + (q.durationMinutes || 0), 0);

  return (
    <div className="db-shell">
      {/* Sidebar */}
      <div className="db-sidebar">
        <div className="db-sidebar-logo"> DeeBuster</div>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              background: 'var(--gold)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto',
              fontSize: 26,
            }}
          >
            👩‍🏫
          </div>
          <div style={{ color: '#fff', fontSize: 13, fontWeight: 600, marginTop: 8 }}>{user?.name}</div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: 11 }}>Teacher</div>
        </div>
        <button className="db-nav-item db-nav-item--active">📊 Dashboard</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/attendance')}>📅 Attendance</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/classes')}>🏫 My Classes</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/create-quiz')}>➕ Create Quiz</button>
        <div className="db-sidebar-footer">
          <button className="db-nav-item" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      {/* Main content */}
      <div className="db-main">
        <div className="db-topbar">
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>
              Welcome, {user?.name?.split(' ')[0]}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
              Here's an overview of your quizzes.
            </p>
          </div>
        </div>

        {error && <p style={{ color: '#E23F5C' }}>{error}</p>}

        {/* Stat cards */}
        <div className="db-stat-grid">
          <div className="db-stat-card db-stat-card--blue">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Total Quizzes</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{quizzes.length}</div>
          </div>
          <div className="db-stat-card db-stat-card--gold">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8 }}>Total Quiz Time</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{totalDuration} min</div>
          </div>
          <div className="db-stat-card db-stat-card--navy">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Role</div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>Teacher</div>
          </div>
        </div>

        {/* Attendance quick link */}
        <div className="db-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 24 }}>
          <div>
            <strong>Attendance Log</strong>
            <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>
              See which students checked in on any given day.
            </p>
          </div>
          <button onClick={() => navigate('/teacher/attendance')} className="db-btn db-btn--accent">
            View Attendance
          </button>
        </div>

        <h3 style={{ color: 'var(--navy)', fontSize: 16, marginBottom: 14 }}>Your Quizzes</h3>

        {quizzes.length === 0 ? (
          <div className="db-card">
            <p style={{ margin: 0, color: 'var(--text-muted)' }}>No quizzes created yet.</p>
          </div>
        ) : (
          quizzes.map((q) => (
            <div key={q._id} className="db-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
              <div style={{ cursor: 'pointer' }} onClick={() => navigate(`/teacher/quiz/${q._id}`)}>
  <strong style={{ fontSize: 16 }}>{q.title}</strong>
  <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>{q.durationMinutes} minutes</div>
</div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  onClick={() => navigate(`/teacher/quiz/${q._id}/violations`)}
                  className="db-btn"
                  style={{ background: '#FFE8E8', color: '#E23F5C', padding: '10px 18px', fontSize: 13 }}
                >
                  Violations
                </button>
                <button
                  onClick={() => navigate(`/quiz/${q._id}/scoreboard`)}
                  className="db-btn db-btn--primary"
                  style={{ padding: '10px 18px', fontSize: 13 }}
                >
                  Scoreboard
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default TeacherDashboard;