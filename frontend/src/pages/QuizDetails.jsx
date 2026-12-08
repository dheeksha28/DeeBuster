import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';

function QuizDetails() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [quiz, setQuiz] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [duration, setDuration] = useState(10);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  useEffect(() => {
    API.get(`/quiz/teacher/${quizId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setQuiz(res.data);
        setDuration(res.data.durationMinutes);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load quiz');
        setLoading(false);
      });
  }, [quizId, token]);

  const handleSaveDuration = async () => {
    setSaving(true);
    setSaveMsg('');
    try {
      await API.patch(
        `/quiz/${quizId}/duration`,
        { durationMinutes: duration },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSaveMsg('Duration updated!');
      setTimeout(() => setSaveMsg(''), 2000);
    } catch (err) {
      setSaveMsg(err.response?.data?.message || 'Failed to update');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="db-page"><p style={{ color: 'var(--text-muted)' }}>Loading...</p></div>;
  if (error) return <div className="db-page"><p style={{ color: '#E23F5C' }}>{error}</p></div>;

  return (
    <div className="db-page">
      <button className="db-btn db-btn--ghost" onClick={() => navigate('/teacher-dashboard')} style={{ marginBottom: 24 }}>
        ← Back to Dashboard
      </button>

      <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 4px', color: 'var(--navy)' }}>{quiz.title}</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>
        {quiz.classId?.name} · {quiz.questions.length} question{quiz.questions.length !== 1 ? 's' : ''}
      </p>

      {/* Duration editor */}
      <div className="db-card" style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <label className="db-label" style={{ marginBottom: 4 }}>Time Limit (minutes)</label>
          <input
            type="number"
            min="1"
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value))}
            className="db-input"
            style={{ width: 100, marginBottom: 0 }}
          />
        </div>
        <button onClick={handleSaveDuration} disabled={saving} className="db-btn db-btn--accent" style={{ marginTop: 20 }}>
          {saving ? 'Saving...' : 'Update Duration'}
        </button>
        {saveMsg && <span style={{ color: 'var(--blue)', fontSize: 13, marginTop: 22 }}>{saveMsg}</span>}
      </div>

      <h3 style={{ color: 'var(--navy)', fontSize: 16, margin: '28px 0 14px' }}>Questions</h3>

      {quiz.questions.map((q, i) => (
        <div key={q._id || i} className="db-card">
          <strong style={{ display: 'block', marginBottom: 12 }}>
            {i + 1}. {q.questionText}
          </strong>
          {q.options.map((opt, idx) => (
            <div
              key={idx}
              style={{
                padding: '10px 14px',
                borderRadius: 10,
                marginBottom: 8,
                background: idx === q.correctAnswerIndex ? '#E1F8EC' : 'var(--bg)',
                border: idx === q.correctAnswerIndex ? '1.5px solid #1D9A5F' : '1px solid var(--border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{opt}</span>
              {idx === q.correctAnswerIndex && (
                <span className="db-badge db-badge--green">CORRECT</span>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

export default QuizDetails;