import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

function JoinClass() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const [joinCode, setJoinCode] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await API.post(
        '/class/join',
        { joinCode: joinCode.trim().toUpperCase() },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess(`Joined "${res.data.className}"! Redirecting...`);
      setTimeout(() => navigate('/student-dashboard'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to join class');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <button className="db-nav-item" onClick={() => navigate('/student-dashboard')}>📊 Dashboard</button>
        <button className="db-nav-item db-nav-item--active">🏫 Join Class</button>
      </div>

      <div className="db-main" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="db-card" style={{ maxWidth: 380, width: '100%', textAlign: 'center' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>🏫</div>
          <h1 style={{ fontSize: 22, fontWeight: 800, margin: '0 0 4px', color: 'var(--navy)' }}>Join a Class</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '0 0 24px' }}>
            Ask your teacher for the class join code.
          </p>

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="e.g. 32CCAF"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              className="db-input mono"
              style={{ textAlign: 'center', fontSize: 18, letterSpacing: '0.15em', textTransform: 'uppercase' }}
              maxLength={6}
              required
            />

            {error && <p style={{ color: '#E23F5C', fontSize: 13 }}>{error}</p>}
            {success && <p style={{ color: '#1D9A5F', fontSize: 13, fontWeight: 600 }}>{success}</p>}

            <button type="submit" disabled={loading} className="db-btn db-btn--primary" style={{ width: '100%', marginTop: 4 }}>
              {loading ? 'Joining...' : 'Join Class'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default JoinClass;