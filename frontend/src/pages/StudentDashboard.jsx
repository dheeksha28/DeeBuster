import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import API from '../api/axios';
import BoyCharacter from '../assets/welcome.png';
import GirlCharacter from '../assets/welcome2.png';

const RING_GRADIENTS = {
  green: ['#5A8CFF', '#2F5FFF'],
  gold: ['#FFE27A', '#FFC93C'],
  red: ['#16214F', '#0B1642'],
};

function ProgressRing({ percent, size = 130, level = 'gold' }) {
  const stroke = 12;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percent / 100) * circumference;
  const gradId = `ring-grad-${level}`;
  const [start, end] = RING_GRADIENTS[level];

  return (
    <svg width={size} height={size}>
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={start} />
          <stop offset="100%" stopColor={end} />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={radius} stroke="#EFF2F9" strokeWidth={stroke} fill="none" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        stroke={`url(#${gradId})`}
        strokeWidth={stroke}
        fill="none"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: 'stroke-dashoffset 0.6s ease' }}
      />
      <text x="50%" y="50%" textAnchor="middle" dy="8" fontSize="24" fontWeight="800" fill="var(--navy)">
        {percent}%
      </text>
    </svg>
  );
}

function LeetCodeLogo({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M13.483 0a1.374 1.374 0 0 0-.961.438L7.116 6.226l-3.854 4.126a5.266 5.266 0 0 0-1.209 2.104 5.35 5.35 0 0 0-.125.513 5.527 5.527 0 0 0 .062 2.362 3.999 3.999 0 0 0 .381 1.017 4.78 4.78 0 0 0 .807 1.081l4.235 4.217.008.008c.222.222.469.401.702.581.216.166.42.31.647.435.06.037.126.075.196.112.09.05.184.101.291.15.05.024.108.05.163.075a4.98 4.98 0 0 0 .672.234c.16.045.32.08.483.106.128.021.257.037.386.05a5.163 5.163 0 0 0 1.024-.03c.16-.02.319-.045.478-.076.16-.03.32-.067.478-.11a4.958 4.958 0 0 0 .935-.353c.155-.078.306-.163.454-.256.297-.187.579-.404.842-.65l2.965-2.94a1.375 1.375 0 0 0-1.938-1.94l-2.964 2.94c-.09.084-.183.16-.279.226-.15.104-.31.19-.475.256-.11.045-.222.083-.336.113a2.417 2.417 0 0 1-.976.041 2.32 2.32 0 0 1-.343-.075 2.407 2.407 0 0 1-.336-.13c-.11-.052-.216-.113-.317-.184-.114-.08-.222-.169-.323-.269L6.9 15.542a2.115 2.115 0 0 1-.35-.462 1.68 1.68 0 0 1-.171-.43 2.148 2.148 0 0 1-.028-.933 2.03 2.03 0 0 1 .052-.226 2.245 2.245 0 0 1 .518-.9l3.85-4.12 3.847-4.117a1.375 1.375 0 0 0-1.005-2.31L13.483 0z"
        fill="#FFA116"
      />
      <path
        d="M22.14 20.6a1.375 1.375 0 0 0-1.375-1.375H10.14a1.375 1.375 0 1 0 0 2.75h10.625A1.375 1.375 0 0 0 22.14 20.6z"
        fill="#B3B3B3"
      />
    </svg>
  );
}

function StudentDashboard() {
  const [quizzes, setQuizzes] = useState([]);
  const [joinedClasses, setJoinedClasses] = useState([]);
  const [completedQuizIds, setCompletedQuizIds] = useState([]);
  const [activityData, setActivityData] = useState([]);
  const [error, setError] = useState('');
  const [attendanceMarked, setAttendanceMarked] = useState(false);
  const [attendanceLoading, setAttendanceLoading] = useState(true);
  const [attendanceMsg, setAttendanceMsg] = useState('');
  const [todayStats, setTodayStats] = useState({ todayCoins: 0, quizzesTakenToday: 0, flaggedToday: false });
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem('user'));
  const token = localStorage.getItem('token');

  useEffect(() => {
    if (!token) {
      navigate('/');
      return;
    }

    API.get('/quiz/all', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setQuizzes(res.data))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load quizzes'));

    API.get('/submissions/mine', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setCompletedQuizIds(res.data.map((s) => s.quiz)))
      .catch(() => {});

    API.get('/submissions/today', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setTodayStats(res.data))
      .catch(() => {});

    API.get('/submissions/activity', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => setActivityData(res.data))
      .catch(() => {});

    API.get('/class/joined', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setJoinedClasses(res.data);
        if (res.data.length > 0) {
          const firstClassId = res.data[0]._id;
          API.get(`/attendance/today/${firstClassId}`, { headers: { Authorization: `Bearer ${token}` } })
            .then((r) => {
              setAttendanceMarked(r.data.marked);
              setAttendanceLoading(false);
            })
            .catch(() => setAttendanceLoading(false));
        } else {
          setAttendanceLoading(false);
        }
      })
      .catch(() => setAttendanceLoading(false));
  }, [navigate, token]);

  const handleMarkAttendance = async () => {
    if (joinedClasses.length === 0) return;
    try {
      const res = await API.post(
        '/attendance/mark',
        { classId: joinedClasses[0]._id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setAttendanceMarked(true);
      setAttendanceMsg(`Marked! +${res.data.coinsAwarded} coins`);
      setTodayStats((prev) => ({ ...prev, todayCoins: prev.todayCoins + res.data.coinsAwarded }));
    } catch (err) {
      setAttendanceMsg(err.response?.data?.message || 'Failed to mark attendance');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const coins = user?.coins ?? 0;
  const coinProgress = Math.min(100, Math.round((coins / 100) * 100));
  const DAILY_TARGET = 40;
  const dailyPercent = Math.min(100, Math.round((todayStats.todayCoins / DAILY_TARGET) * 100));

  let ringLevel = 'red';
  let performanceLabel = 'No activity yet today';
  if (todayStats.flaggedToday) {
    ringLevel = 'red';
    performanceLabel = 'Flagged attempt today';
  } else if (dailyPercent >= 70) {
    ringLevel = 'green';
    performanceLabel = 'Great day!';
  } else if (dailyPercent >= 35) {
    ringLevel = 'gold';
    performanceLabel = 'Average day';
  } else if (todayStats.todayCoins > 0) {
    ringLevel = 'red';
    performanceLabel = 'Slow start today';
  }

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <img
            src={`https://api.dicebear.com/9.x/adventurer/svg?seed=${user?.avatarSeed || 'default'}`}
            alt="avatar"
            style={{ width: 64, height: 64, borderRadius: '50%', background: '#fff', padding: 4 }}
          />
          <div style={{ color: '#fff', fontSize: 13, fontWeight: 600, marginTop: 8 }}>{user?.name}</div>
        </div>

        <button className="db-nav-item db-nav-item--active">📊 Dashboard</button>
        <button className="db-nav-item" onClick={() => navigate('/student/join-class')}>🏫 Join Class</button>
        <button
          className="db-nav-item"
          onClick={() => navigate('/practice-hub')}
          style={{ display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <LeetCodeLogo size={18} /> Practice Hub
        </button>
        <button className="db-nav-item" onClick={() => navigate('/avatar-shop')}>🎭 Avatar Shop</button>
        <div className="db-sidebar-footer">
          <button className="db-nav-item" onClick={handleLogout}>🚪 Logout</button>
        </div>
      </div>

      <div className="db-main">
        <div
          className="db-card"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'linear-gradient(135deg, #FFF8E9 0%, #FFFFFF 60%)',
            marginBottom: 20,
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>
              Welcome, {user?.name?.split(' ')[0]}
            </h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
              Here's what's happening today.
            </p>
          </div>
          <img
            src={user?.gender === 'male' ? BoyCharacter : GirlCharacter}
            alt="Welcome"
            style={{ width: 130 }}
          />
        </div>

        {error && <p style={{ color: '#E23F5C' }}>{error}</p>}

        {joinedClasses.length === 0 && (
          <div className="db-card" style={{ background: '#FFF3D6', border: 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong style={{ color: '#8a6a10' }}>You haven't joined a class yet</strong>
              <p style={{ margin: '4px 0 0', color: '#8a6a10', fontSize: 13 }}>Join one to see quizzes and mark attendance.</p>
            </div>
            <button onClick={() => navigate('/student/join-class')} className="db-btn db-btn--primary">
              Join Class
            </button>
          </div>
        )}

        <div className="db-stat-grid">
          <div className="db-stat-card db-stat-card--gold">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.8 }}>Coins</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{coins}</div>
          </div>
          <div className="db-stat-card db-stat-card--blue">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Quizzes Available</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{quizzes.length}</div>
          </div>
          <div className="db-stat-card db-stat-card--green">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Attendance Today</div>
            <div style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}>
              {attendanceLoading ? '...' : attendanceMarked ? '✓ Present' : 'Not marked'}
            </div>
          </div>
          <div className="db-stat-card db-stat-card--navy">
            <div style={{ fontSize: 13, fontWeight: 600, opacity: 0.85 }}>Classes Joined</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{joinedClasses.length}</div>
          </div>
        </div>

        <div className="db-two-col">
          <div className="db-card" style={{ textAlign: 'center' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>Today's Performance</h3>
            <p style={{ margin: '0 0 16px', fontSize: 12, color: RING_GRADIENTS[ringLevel][1], fontWeight: 700 }}>
              {performanceLabel}
            </p>
            <ProgressRing percent={dailyPercent} level={ringLevel} />
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 12 }}>
              {todayStats.todayCoins} coins earned today
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 11, marginTop: -8 }}>
              Total: {coins} coins ({coinProgress}% to next reward)
            </p>
          </div>

          <div className="db-card">
            <h3 style={{ margin: '0 0 16px', fontSize: 15 }}>Available Quizzes</h3>
            {quizzes.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No quizzes available yet.</p>
            ) : (
              quizzes.map((q) => {
                const isCompleted = completedQuizIds.includes(q._id);
                return (
                  <div
                    key={q._id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '12px 0',
                      borderBottom: '1px solid var(--border)',
                    }}
                  >
                    <div>
                      <strong style={{ fontSize: 14 }}>{q.title}</strong>
                      <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                        {q.durationMinutes} min {q.classId?.name ? `· ${q.classId.name}` : ''}
                      </div>
                    </div>
                    {isCompleted ? (
                      <span className="db-badge db-badge--green">✓ Completed</span>
                    ) : (
                      <button onClick={() => navigate(`/quiz/${q._id}`)} className="db-btn db-btn--primary" style={{ padding: '8px 16px', fontSize: 13 }}>
                        Take Quiz
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="db-card" style={{ marginTop: 20 }}>
          <h3 style={{ margin: '0 0 4px', fontSize: 15 }}>Activity Trend</h3>
          <p style={{ margin: '0 0 16px', fontSize: 12, color: 'var(--text-muted)' }}>
            Your quiz ranking over the last 30 days — higher means you placed better against classmates.
          </p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={activityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="performanceGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--blue)" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="var(--blue)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#8A94A6' }}
                axisLine={false}
                tickLine={false}
                interval={Math.max(0, Math.floor(activityData.length / 8) - 1)}
              />
              <YAxis
                domain={[0, 100]}
                tick={{ fontSize: 12, fill: '#8A94A6' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: 10, border: '1px solid var(--border)', fontSize: 13 }}
                formatter={(value) => (value === null ? ['No activity', ''] : [`${value}% ranking`, ''])}
              />
              <Area
                type="monotone"
                dataKey="performance"
                stroke="var(--blue)"
                strokeWidth={3}
                fill="url(#performanceGradient)"
                connectNulls={false}
                dot={{ r: 3, fill: 'var(--blue)' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {joinedClasses.length > 0 && !attendanceLoading && !attendanceMarked && (
          <div className="db-card" style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <strong>Mark today's attendance</strong>
              <p style={{ margin: '4px 0 0', color: 'var(--text-muted)', fontSize: 13 }}>Earn a couple of coins just for checking in.</p>
            </div>
            <button onClick={handleMarkAttendance} className="db-btn db-btn--accent">
              Mark Present
            </button>
          </div>
        )}
        {attendanceMsg && <p style={{ marginTop: 10, fontSize: 13, color: 'var(--blue)' }}>{attendanceMsg}</p>}
      </div>
    </div>
  );
}

export default StudentDashboard;