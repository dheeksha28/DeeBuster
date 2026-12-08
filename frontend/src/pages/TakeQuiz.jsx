import { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';

const MAX_VIOLATIONS = 3;

function TakeQuiz() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [violationCount, setViolationCount] = useState(0);
  const [locked, setLocked] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null); // seconds remaining

  const violationCountRef = useRef(0);
  const submittingRef = useRef(false); // prevents double-submit from timer race

  useEffect(() => {
    API.get(`/quiz/${quizId}`, { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setQuiz(res.data);
        setTimeLeft(res.data.durationMinutes * 60);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load quiz');
        setLoading(false);
      });
  }, [quizId, token]);

  const logViolation = useCallback(
    async (type) => {
      if (violationCountRef.current >= MAX_VIOLATIONS) return;

      violationCountRef.current += 1;
      setViolationCount(violationCountRef.current);

      try {
        await API.post(
          '/violations',
          { quizId, type },
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } catch (err) {
        console.error('Failed to log violation', err);
      }

      if (violationCountRef.current >= MAX_VIOLATIONS) {
        setLocked(true);
      }
    },
    [quizId, token]
  );

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) logViolation('tab_switch');
    };
    const handleCopy = () => logViolation('copy');
    const handlePaste = () => logViolation('paste');
    const handleBlur = () => logViolation('window_blur');

    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('copy', handleCopy);
    document.addEventListener('paste', handlePaste);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', handleCopy);
      document.removeEventListener('paste', handlePaste);
      window.removeEventListener('blur', handleBlur);
    };
  }, [logViolation]);

  const handleAnswerSelect = (questionId, optionIndex) => {
    setAnswers({ ...answers, [questionId]: optionIndex });
  };

  const handleSubmit = useCallback(async () => {
    if (submittingRef.current) return; // guard against double-submit
    submittingRef.current = true;
    setSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([questionId, selectedOption]) => ({
        questionId,
        selectedOption,
      }));

      const res = await API.post(
        '/submissions',
        { quizId, answers: formattedAnswers },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setResult(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit quiz');
    } finally {
      setSubmitting(false);
    }
  }, [answers, quizId, token]);

  // Countdown timer — ticks every second, auto-submits at zero
  useEffect(() => {
    if (timeLeft === null || result || locked) return;

    if (timeLeft <= 0) {
      handleSubmit();
      return;
    }

    const interval = setInterval(() => {
      setTimeLeft((prev) => (prev !== null ? prev - 1 : prev));
    }, 1000);

    return () => clearInterval(interval);
  }, [timeLeft, result, locked, handleSubmit]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (loading) return <div className="db-page"><p style={{ color: 'var(--text-muted)' }}>Loading quiz...</p></div>;
  if (error) return <div className="db-page"><p style={{ color: '#E23F5C' }}>{error}</p></div>;

  // RESULTS SCREEN
  if (result) {
    const percentage = Math.round((result.score / result.totalQuestions) * 100);
    return (
      <div className="db-page" style={{ maxWidth: 480, textAlign: 'center' }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy)', marginBottom: 24 }}>Quiz Submitted</h1>
        <div
          className="db-card"
          style={{
            background: result.wasFlagged ? '#FFE8E8' : '#E1F8EC',
            border: 'none',
          }}
        >
          <p style={{ fontSize: 36, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>
            {result.score} / {result.totalQuestions}
          </p>
          <p style={{ fontSize: 15, color: 'var(--text-muted)', marginTop: 4 }}>{percentage}% correct</p>

          {result.wasFlagged ? (
            <p style={{ color: '#B02A45', fontWeight: 600, marginTop: 14 }}>
              ⚠️ This attempt was flagged for review due to repeated violations. No coins were awarded.
            </p>
          ) : (
            <p style={{ color: '#1D9A5F', fontWeight: 600, marginTop: 14 }}>
              🪙 You earned {result.coinsAwarded} coins!
            </p>
          )}
        </div>

        <button onClick={() => navigate(`/quiz/${quizId}/review`)} className="db-btn db-btn--primary" style={{ width: '100%', marginTop: 16 }}>
  Review Answers
</button>
<button onClick={() => navigate(`/quiz/${quizId}/scoreboard`)} className="db-btn db-btn--accent" style={{ width: '100%', marginTop: 10 }}>
  View Scoreboard
</button>
<button onClick={() => navigate('/student-dashboard')} className="db-btn db-btn--ghost" style={{ width: '100%', marginTop: 10 }}>
  Back to Dashboard
</button>
        
      </div>
    );
  }

  const timeIsLow = timeLeft !== null && timeLeft <= 60;

  return (
    <div className="db-page" style={{ maxWidth: 700 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 10 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, color: 'var(--navy)', margin: 0 }}>{quiz.title}</h1>
        {timeLeft !== null && !locked && (
          <div
            className="mono"
            style={{
              padding: '8px 16px',
              borderRadius: 10,
              fontWeight: 800,
              fontSize: 16,
              background: timeIsLow ? '#FFE8E8' : '#E5EBFF',
              color: timeIsLow ? '#E23F5C' : 'var(--blue)',
              border: timeIsLow ? '1.5px solid #E23F5C' : '1.5px solid var(--blue)',
              animation: timeIsLow ? 'pulseTimer 1s infinite' : 'none',
            }}
          >
            ⏱ {formatTime(timeLeft)}
          </div>
        )}
      </div>

      <style>{`
        @keyframes pulseTimer {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>

      {violationCount > 0 && !locked && (
        <div className="db-card" style={{ background: '#FFF3D6', border: 'none' }}>
          <p style={{ margin: 0, color: '#8a6a10', fontWeight: 600 }}>
            ⚠️ Warning {violationCount}/{MAX_VIOLATIONS}: Switching tabs or copy/paste is being monitored.
          </p>
        </div>
      )}

      {locked && !result && (
        <div className="db-card" style={{ background: '#FFE8E8', border: 'none' }}>
          <p style={{ margin: 0, color: '#B02A45', fontWeight: 600 }}>
            🚫 Quiz locked due to repeated violations. Click below to submit your flagged attempt.
          </p>
          <button onClick={handleSubmit} disabled={submitting} className="db-btn db-btn--primary" style={{ marginTop: 14, width: '100%' }}>
            {submitting ? 'Submitting...' : 'Submit Flagged Attempt'}
          </button>
        </div>
      )}

      {!locked && (
        <>
          {quiz.questions.map((q, i) => (
            <div key={q._id} className="db-card">
              <p style={{ fontWeight: 700, marginTop: 0, marginBottom: 14 }}>
                {i + 1}. {q.questionText}
              </p>
              {q.options.map((opt, idx) => {
                const selected = answers[q._id] === idx;
                return (
                  <label
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '10px 14px',
                      borderRadius: 10,
                      marginBottom: 8,
                      cursor: 'pointer',
                      background: selected ? '#E5EBFF' : 'var(--bg)',
                      border: selected ? '1.5px solid var(--blue)' : '1px solid var(--border)',
                    }}
                  >
                    <input
                      type="radio"
                      name={q._id}
                      checked={selected}
                      onChange={() => handleAnswerSelect(q._id, idx)}
                    />
                    <span>{opt}</span>
                  </label>
                );
              })}
            </div>
          ))}

          <button onClick={handleSubmit} disabled={submitting} className="db-btn db-btn--primary" style={{ width: '100%', padding: 14 }}>
            {submitting ? 'Submitting...' : 'Submit Quiz'}
          </button>
        </>
      )}
    </div>
  );
}

export default TakeQuiz;