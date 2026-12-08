import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';

function QuizReview() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [review, setReview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get(`/submissions/review/${quizId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setReview(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load review');
        setLoading(false);
      });
  }, [quizId, token]);

  if (loading) return <div className="db-page"><p style={{ color: 'var(--text-muted)' }}>Loading review...</p></div>;
  if (error) return <div className="db-page"><p style={{ color: '#E23F5C' }}>{error}</p></div>;

  return (
    <div className="db-page" style={{ maxWidth: 700 }}>
      <button className="db-btn db-btn--ghost" onClick={() => navigate('/student-dashboard')} style={{ marginBottom: 20 }}>
        ← Back to Dashboard
      </button>

      <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy)', marginBottom: 4 }}>{review.title}</h1>
      <p style={{ color: 'var(--text-muted)', fontSize: 14, marginBottom: 24 }}>
        You scored {review.score} / {review.totalQuestions}
        {review.wasFlagged && <span style={{ color: '#E23F5C', fontWeight: 600 }}> · Flagged attempt</span>}
      </p>

      {review.questions.map((q, i) => (
        <div key={i} className="db-card">
          <p style={{ fontWeight: 700, marginTop: 0, marginBottom: 14 }}>
            {i + 1}. {q.questionText}
          </p>

          {q.options.map((opt, idx) => {
            const isCorrectAnswer = idx === q.correctAnswerIndex;
            const isStudentPick = idx === q.selectedOption;

            let background = 'var(--bg)';
            let border = '1px solid var(--border)';
            let icon = null;

            if (isCorrectAnswer) {
              background = '#E1F8EC';
              border = '1.5px solid #1D9A5F';
              icon = <span className="db-badge db-badge--green">CORRECT</span>;
            }
            if (isStudentPick && !isCorrectAnswer) {
              background = '#FFE8E8';
              border = '1.5px solid #E23F5C';
              icon = <span className="db-badge db-badge--red">YOUR ANSWER</span>;
            }
            if (isStudentPick && isCorrectAnswer) {
              icon = <span className="db-badge db-badge--green">✓ YOUR ANSWER — CORRECT</span>;
            }

            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 14px',
                  borderRadius: 10,
                  marginBottom: 8,
                  background,
                  border,
                  gap: 10,
                  flexWrap: 'wrap',
                }}
              >
                <span>{opt}</span>
                {icon}
              </div>
            );
          })}

          {q.selectedOption === null && (
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 8, fontStyle: 'italic' }}>
              You didn't answer this question.
            </p>
          )}
        </div>
      ))}
    </div>
  );
}

export default QuizReview;