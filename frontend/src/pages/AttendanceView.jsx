import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

function getTodayString() {
  return new Date().toISOString().split('T')[0];
}

function AttendanceView() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(getTodayString());
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    API.get('/class/my', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setClasses(res.data);
        if (res.data.length > 0) {
          setClassId(res.data[0]._id);
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchAttendance = async (cId, selectedDate) => {
    if (!cId) return;
    setLoading(true);
    setError('');
    try {
      const res = await API.get(`/attendance/class/${cId}/date/${selectedDate}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setRecords(res.data);
      setSearched(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (classId) fetchAttendance(classId, date);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [classId]);

  const handleDateChange = (e) => {
    const newDate = e.target.value;
    setDate(newDate);
    fetchAttendance(classId, newDate);
  };

  const handleClassChange = (e) => {
    const newClassId = e.target.value;
    setClassId(newClassId);
    fetchAttendance(newClassId, date);
  };

  return (
    <div className="db-page">
      <button className="db-btn db-btn--ghost" onClick={() => navigate('/teacher-dashboard')} style={{ marginBottom: 24 }}>
        ← BACK
      </button>

      <h1 className="db-title">ATTENDANCE LOG</h1>
      <p className="db-subtitle">// daily presence records</p>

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
            before you can view attendance.
          </p>
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', marginBottom: 24 }}>
            <div>
              <label className="db-label">Class</label>
              <select value={classId} onChange={handleClassChange} className="db-input" style={{ minWidth: 200 }}>
                {classes.map((c) => (
                  <option key={c._id} value={c._id}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="db-label">Select Date</label>
              <input
                type="date"
                value={date}
                onChange={handleDateChange}
                className="db-input mono"
                style={{ maxWidth: 220 }}
              />
            </div>
          </div>

          {loading && <p className="mono" style={{ color: 'var(--text-muted)' }}>LOADING...</p>}
          {error && <p style={{ color: 'var(--magenta)' }}>{error}</p>}

          {searched && !loading && (
            <>
              <p className="mono" style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>
                {records.length} STUDENT{records.length !== 1 ? 'S' : ''} PRESENT — {date}
              </p>

              {records.length === 0 ? (
                <div className="db-card">
                  <p style={{ margin: 0, color: 'var(--text-muted)' }}>No attendance records for this date.</p>
                </div>
              ) : (
                records.map((r) => (
                  <div key={r._id} className="db-card db-card--success" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <strong style={{ color: 'var(--text)' }}>{r.student?.name || 'Unknown'}</strong>
                      <div className="mono" style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 2 }}>
                        {r.student?.email}
                      </div>
                    </div>
                    <span className="db-badge db-badge--green">PRESENT</span>
                  </div>
                ))
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default AttendanceView;