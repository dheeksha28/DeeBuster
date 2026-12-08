import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';

function Scoreboard() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const user = JSON.parse(localStorage.getItem('user'));

  const [scoreboard, setScoreboard] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get(`/submissions/quiz/${quizId}/scoreboard`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setScoreboard(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load scoreboard');
        setLoading(false);
      });
  }, [quizId, token]);

  const backPath = user?.role === 'teacher' ? '/teacher-dashboard' : '/student-dashboard';

  if (loading) return <p style={{ textAlign: 'center', marginTop: 50 }}>Loading scoreboard...</p>;
  if (error) return <p style={{ textAlign: 'center', marginTop: 50, color: 'red' }}>{error}</p>;

  return (
    <div style={{ maxWidth: 600, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <button onClick={() => navigate(backPath)} style={{ marginBottom: 20 }}>
        ← Back to Dashboard
      </button>

      <h1>Scoreboard</h1>

      {scoreboard.length === 0 ? (
        <p>No submissions yet.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: 20 }}>
          <thead>
            <tr style={{ borderBottom: '2px solid #333', textAlign: 'left' }}>
              <th style={{ padding: 8 }}>Rank</th>
              <th style={{ padding: 8 }}>Name</th>
              <th style={{ padding: 8 }}>Score</th>
              <th style={{ padding: 8 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {scoreboard.map((entry) => (
              <tr
                key={entry.rank}
                style={{
                  borderBottom: '1px solid #eee',
                  background: entry.rank === 1 ? '#fff8e1' : 'transparent',
                }}
              >
                <td style={{ padding: 8, fontWeight: entry.rank === 1 ? 700 : 400 }}>
                  {entry.rank === 1 ? '🏆 1' : entry.rank}
                </td>
                <td style={{ padding: 8 }}>{entry.name}</td>
                <td style={{ padding: 8 }}>
                  {entry.score} / {entry.totalQuestions}
                </td>
                <td style={{ padding: 8 }}>
                  {entry.wasFlagged ? (
                    <span style={{ color: '#dc3545', fontWeight: 600 }}>Flagged</span>
                  ) : (
                    <span style={{ color: '#28a745' }}>Clean</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default Scoreboard;