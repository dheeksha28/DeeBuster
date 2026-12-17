import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { LiveKitRoom, VideoConference } from '@livekit/components-react';
import '@livekit/components-styles';
import API from '../api/axios';
import { AttendanceTable } from './LiveHome';
import './LiveClass.css';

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
    <div className="lc-bar">
      <div className="lc-row">
        <span className="lc-live">Live</span>
        <span className="lc-count">{waiting.length} waiting</span>
        <span className="lc-space" />
        {waiting.length > 0 && <button className="lc-btn lc-yes" onClick={() => decide('admit', { all: true })}>Admit all</button>}
        <button className="lc-btn" onClick={() => setShow(!show)}>{show ? 'Hide attendance' : 'Attendance'}</button>
        <button className="lc-btn lc-end" onClick={end}>End class</button>
      </div>
      {waiting.map((w) => (
        <div key={w._id} className="lc-request">
          <span className="lc-avatar">{w.student.name.charAt(0).toUpperCase()}</span>
          <span><strong>{w.student.name}</strong> wants to join</span>
          <span className="lc-space" />
          <button className="lc-btn lc-yes" onClick={() => decide('admit', { studentId: w.student._id })}>Admit</button>
          <button className="lc-btn lc-no" onClick={() => decide('reject', { studentId: w.student._id })}>Reject</button>
        </div>
      ))}
      {show && <div className="lc-panel"><AttendanceTable classId={classId} /></div>}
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
    const waiting = message.startsWith('Waiting') || message.startsWith('Connecting');
    return (
      <div className="lc-lobby">
        <div className={waiting ? 'lc-orb lc-pulse' : 'lc-orb'}>{waiting ? '🎓' : '🚪'}</div>
        <h2 role="status">{message}</h2>
        {waiting && (
          <>
            <p>Stay on this page. You’ll enter automatically.</p>
            <div className="lc-dots" aria-hidden="true"><i /><i /><i /></div>
          </>
        )}
        <button className="lc-btn" onClick={back}>Back</button>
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
        video={true}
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