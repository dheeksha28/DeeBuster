import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';

function QuizViolations() {
  const { quizId } = useParams();
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [violations, setViolations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    API.get(`/violations/quiz/${quizId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        setViolations(res.data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.response?.data?.message || 'Failed to load violations');
        setLoading(false);
      });
  }, [quizId, token]);

  // Group violations by student, so the teacher sees one row per student, not one row per event
  const groupedByStudent = violations.reduce((acc, v) => {
    const studentId = v.student?._id || 'unknown';
    if (!acc[studentId]) {
      acc[studentId] = {
        name: v.student?.name || 'Unknown Student',
        email: v.student?.email || '',
        events: [],
      };
    }
    acc[studentId].events.push(v);
    return acc;
  }, {});

  const studentList = Object.values(groupedByStudent);

  if (loading) return <p style={{ textAlign: 'center', marginTop: 50 }}>Loading violations...</p>;
  if (error) return <p style={{ textAlign: 'center', marginTop: 50, color: 'red' }}>{error}</p>;

  return (
    <div style={{ maxWidth: 800, margin: '40px auto', fontFamily: 'sans-serif' }}>
      <button onClick={() => navigate('/teacher-dashboard')} style={{ marginBottom: 20 }}>
        ← Back to Dashboard
      </button>

      <h1>Violation Report</h1>
      <p style={{ color: '#666' }}>
        {studentList.length} student{studentList.length !== 1 ? 's' : ''} flagged
      </p>

      {studentList.length === 0 ? (
        <p style={{ color: 'green', fontWeight: 600 }}>
          No violations recorded — every attempt so far looks genuine.
        </p>
      ) : (
        studentList.map((student, i) => (
          <div
            key={i}
            style={{
              border: '1px solid #ddd',
              borderRadius: 6,
              padding: 16,
              marginBottom: 16,
              background: student.events.length >= 3 ? '#f8d7da' : '#fff3cd',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <div>
                <strong>{student.name}</strong>
                <div style={{ fontSize: 13, color: '#555' }}>{student.email}</div>
              </div>
              <div style={{ fontWeight: 700 }}>
                {student.events.length} violation{student.events.length !== 1 ? 's' : ''}
                {student.events.length >= 3 ? ' — LOCKED' : ''}
              </div>
            </div>

            <ul style={{ marginTop: 10, fontSize: 14 }}>
              {student.events.map((e, idx) => (
                <li key={idx}>
                  <strong>{formatType(e.type)}</strong> at{' '}
                  {new Date(e.timestamp).toLocaleTimeString()}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

function formatType(type) {
  const map = {
    tab_switch: 'Switched Tab',
    copy: 'Copied Text',
    paste: 'Pasted Text',
    window_blur: 'Left Browser Window',
  };
  return map[type] || type;
}

export default QuizViolations;