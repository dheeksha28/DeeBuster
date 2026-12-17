import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const time = (d) => (d ? new Date(d).toLocaleString() : 'Still in class');

export function AttendanceTable({ classId }) {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    const load = () => API.get(`/live/${classId}/attendance`, auth()).then((r) => setRows(r.data)).catch(() => {});
    load();
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [classId]);
  if (!rows.length) return <p>No attendance recorded yet.</p>;
  return (
    <table style={{ width: '100%', textAlign: 'left', fontSize: 13 }}>
      <thead><tr><th>Student</th><th>Joined</th><th>Left</th><th>Minutes</th></tr></thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}><td>{r.name}</td><td>{time(r.joinedAt)}</td><td>{time(r.leftAt)}</td><td>{r.minutes ?? '-'}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export default function LiveHome({ role }) {
  const navigate = useNavigate();
  const teacher = role === 'teacher';
  const [classes, setClasses] = useState([]);
  const [mine, setMine] = useState([]);
  const [open, setOpen] = useState('');
  const [error, setError] = useState('');
  const [code, setCode] = useState('');

  const join = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const { data } = await API.post('/live/join-by-code', { joinCode: code }, auth());
      navigate(`/student/live/${data.classId}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not join');
    }
  };

  useEffect(() => {
    const fail = (e) => setError(e.response?.data?.message || 'Could not load');
    if (teacher) API.get('/class/my', auth()).then((r) => setClasses(r.data)).catch(fail);
    if (!teacher) API.get('/live/my-attendance', auth()).then((r) => setMine(r.data)).catch(fail);
  }, [teacher]);

  return (
    <div style={{ maxWidth: 800, margin: '0 auto', padding: 20 }}>
      <button className="db-btn db-btn--ghost" onClick={() => navigate(`/${role}-dashboard`)}>← Dashboard</button>
      <h2>{teacher ? 'Live Classes' : 'Join Class'}</h2>
      {!teacher && (
        <form onSubmit={join} className="db-card">
          <input className="db-input" placeholder="Enter class code" value={code} onChange={(e) => setCode(e.target.value)} required />
          <button type="submit" className="db-btn db-btn--primary">Join</button>
        </form>
      )}
      {error && <p style={{ color: '#E23F5C' }}>{error}</p>}
      {classes.map((c) => (
        <div key={c._id} className="db-card">
          <strong>{c.name}</strong>{' '}
          <button className="db-btn db-btn--primary" onClick={() => navigate(`/${role}/live/${c._id}`)}>
            Start class
          </button>{' '}
          {teacher && (
            <button className="db-btn db-btn--ghost" onClick={() => setOpen(open === c._id ? '' : c._id)}>Attendance</button>
          )}
          {open === c._id && <AttendanceTable classId={c._id} />}
        </div>
      ))}
      {!teacher && (
        <div className="db-card">
          <h3>My attendance</h3>
          {mine.length === 0 && <p>No live classes attended yet.</p>}
          {mine.map((m, i) => (
            <p key={i}>{m.className}: {m.sessionsAttended} class(es), {m.hours} hours</p>
          ))}
        </div>
      )}
    </div>
  );
}