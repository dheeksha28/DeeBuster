import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const emptyQuestion = () => ({
  questionText: '',
  options: ['', '', '', ''],
  correctAnswerIndex: 0,
});

function CreateQuiz() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [title, setTitle] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    API.get('/class/my', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setClasses(res.data);
        if (res.data.length > 0) setClassId(res.data[0]._id);
      })
      .catch(() => {});
  }, [token]);

  const handleQuestionTextChange = (index, value) => {
    const updated = [...questions];
    updated[index].questionText = value;
    setQuestions(updated);
  };

  const handleOptionChange = (qIndex, oIndex, value) => {
    const updated = [...questions];
    updated[qIndex].options[oIndex] = value;
    setQuestions(updated);
  };

  const handleCorrectChange = (qIndex, oIndex) => {
    const updated = [...questions];
    updated[qIndex].correctAnswerIndex = oIndex;
    setQuestions(updated);
  };

  const addQuestion = () => setQuestions([...questions, emptyQuestion()]);

  const removeQuestion = (index) => {
    if (questions.length === 1) return;
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!classId) {
      setError('Please create a class first before adding a quiz.');
      return;
    }

    const invalid = questions.some(
      (q) => !q.questionText.trim() || q.options.some((o) => !o.trim())
    );
    if (invalid) {
      setError('Please fill in every question and all 4 options.');
      return;
    }

    setSubmitting(true);
    try {
      await API.post(
        '/quiz/create',
        { title, durationMinutes, classId, questions },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSuccess('Quiz created successfully!');
      setTitle('');
      setQuestions([emptyQuestion()]);
      setTimeout(() => navigate('/teacher-dashboard'), 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create quiz');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <button className="db-nav-item" onClick={() => navigate('/teacher-dashboard')}>📊 Dashboard</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/classes')}>🏫 My Classes</button>
        <button className="db-nav-item db-nav-item--active">➕ Create Quiz</button>
        <button className="db-nav-item" onClick={() => navigate('/teacher/attendance')}>📅 Attendance</button>
      </div>

      <div className="db-main">
        <div className="db-topbar">
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>Create Quiz</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
              Build a quiz and assign it to one of your classes.
            </p>
          </div>
        </div>

        {classes.length === 0 ? (
          <div className="db-card">
            <p style={{ margin: 0 }}>
              You need to{' '}
              <button
                onClick={() => navigate('/teacher/classes')}
                style={{ background: 'none', border: 'none', color: 'var(--blue)', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                create a class
              </button>{' '}
              before you can make a quiz.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="db-card">
              <label className="db-label">Class</label>
              <select value={classId} onChange={(e) => setClassId(e.target.value)} className="db-input" required>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>

              <label className="db-label">Quiz Title</label>
              <input
                type="text"
                placeholder="e.g. Chapter 3 Review"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="db-input"
                required
              />

              <label className="db-label">Duration (minutes)</label>
              <input
                type="number"
                min="1"
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="db-input"
                style={{ maxWidth: 140 }}
                required
              />
            </div>

            <h3 style={{ color: 'var(--navy)', fontSize: 16, margin: '24px 0 14px' }}>Questions</h3>

            {questions.map((q, qIndex) => (
              <div key={qIndex} className="db-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                  <strong>Question {qIndex + 1}</strong>
                  {questions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeQuestion(qIndex)}
                      style={{ background: 'none', border: 'none', color: '#E23F5C', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}
                    >
                      Remove
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Type the question here"
                  value={q.questionText}
                  onChange={(e) => handleQuestionTextChange(qIndex, e.target.value)}
                  className="db-input"
                  required
                />

                <label className="db-label">Options (select the correct one)</label>
                {q.options.map((opt, oIndex) => (
                  <div key={oIndex} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <input
                      type="radio"
                      name={`correct-${qIndex}`}
                      checked={q.correctAnswerIndex === oIndex}
                      onChange={() => handleCorrectChange(qIndex, oIndex)}
                    />
                    <input
                      type="text"
                      placeholder={`Option ${oIndex + 1}`}
                      value={opt}
                      onChange={(e) => handleOptionChange(qIndex, oIndex, e.target.value)}
                      className="db-input"
                      style={{ marginBottom: 0, flex: 1 }}
                      required
                    />
                  </div>
                ))}
              </div>
            ))}

            <button type="button" onClick={addQuestion} className="db-btn db-btn--ghost" style={{ marginBottom: 20 }}>
              + Add Another Question
            </button>

            {error && <p style={{ color: '#E23F5C', fontWeight: 500 }}>{error}</p>}
            {success && <p style={{ color: '#1D9A5F', fontWeight: 500 }}>{success}</p>}

            <button type="submit" disabled={submitting} className="db-btn db-btn--primary" style={{ width: '100%', padding: 14 }}>
              {submitting ? 'Creating...' : 'Create Quiz'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default CreateQuiz;