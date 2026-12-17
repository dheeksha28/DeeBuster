import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import API from '../api/axios';
import { AttendanceTable } from './LiveHome';

const auth = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });

function TeacherBar({ classId, onEnd }) {
  const [waiting, setWaiting] = useState([]);
  const [show, setShow] = useState(false);

  useEffect(() => {
    const load = () => API.get(`/live/${classId}/requests`, auth()).then((r) => setWaiting(r.data)).catch(() => {});
    const timer = setInterval(load, 3000);
    return () => clearInterval(timer);
  }, [classId]);

  const decide = async (action, body) => {
    await API.post(`/live/${classId}/${action}`, body, auth());
    setWaiting((list) => (body.all ? [] : list.filter((w) => w.student._id !== body.studentId)));
  };

  const end = async () => {
    await API.post(`/live/${classId}/end`, {}, auth());
    onEnd();
  };

  return (
    <div style={{ padding: 10, background: '#fff', color: '#111', maxHeight: '35vh', overflow: 'auto' }}>
      <strong>Waiting: {waiting.length}</strong>{' '}
      {waiting.length > 0 && <button onClick={() => decide('admit', { all: true })}>Admit all</button>}{' '}
      <button onClick={() => setShow(!show)}>Attendance</button>{' '}
      <button onClick={end} style={{ color: '#c00' }}>End class</button>
      {waiting.map((w) => (
        <div key={w._id}>
          {w.student.name}{' '}
          <button onClick={() => decide('admit', { studentId: w.student._id })}>Admit</button>{' '}
          <button onClick={() => decide('reject', { studentId: w.student._id })}>Reject</button>
        </div>
      ))}
      {show && <AttendanceTable classId={classId} />}
    </div>
  );
}

export default function LiveClass({ role }) {
  const { classId } = useParams();
  const navigate = useNavigate();
  const teacher = role === 'teacher';
  const [conn, setConn] = useState(null);
  const [message, setMessage] = useState('Connecting...');
  const back = () => navigate(`/${role}/live`);

  useEffect(() => {
    let timer;
    let stopped = false;
    const ask = async () => {
      try {
        const { data } = await API.post(`/live/${classId}/${teacher ? 'start' : 'request'}`, {}, auth());
        if (stopped) return;
        if (data.token) return setConn(data);
        if (data.status === 'rejected') return setMessage('Your teacher did not admit you.');
        setMessage(data.status === 'waiting' ? 'Waiting for your teacher to admit you...' : 'Waiting for your teacher to start the class...');
        timer = setTimeout(ask, 3000);
      } catch (e) {
        if (!stopped) setMessage(e.response?.data?.message || 'Could not connect');
      }
    };
    timer = setTimeout(ask, 0);
    return () => { stopped = true; clearTimeout(timer); };
  }, [classId, teacher]);

  if (!conn) {
    return (
      <div style={{ textAlign: 'center', padding: 60 }}>
        <h3>{message}</h3>
        <button className="db-btn db-btn--ghost" onClick={back}>Back</button>
      </div>
    );
  }

  return (
    <div style={{ height: '100dvh', display: 'flex', flexDirection: 'column' }}>
      {teacher && <TeacherBar classId={classId} onEnd={back} />}
      <LiveKitRoom
        serverUrl={conn.url}
        token={conn.token}
        connect
        audio={false}
        video={false}
        onDisconnected={back}
        onError={(e) => console.error(e)}
        data-lk-theme="default"
        style={{ flex: 1, minHeight: 0 }}
      >
        <VideoConference />
      </LiveKitRoom>
    </div>
  );
}