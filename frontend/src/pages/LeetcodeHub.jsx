import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const DIFFICULTY_COLORS = {
  Easy: { bg: '#E1F8EC', text: '#1D9A5F' },
  Medium: { bg: '#FFF3D6', text: '#B8860B' },
  Hard: { bg: '#FFE8E8', text: '#E23F5C' },
};

function LeetCodeLogo({ size = 32 }) {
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

function LeetcodeHub() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');

  const [problems, setProblems] = useState([]);
  const [solvedCount, setSolvedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadProblems = () => {
    API.get('/leetcode/problems', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setProblems(res.data.problems);
        setSolvedCount(res.data.solvedCount);
        setTotalCount(res.data.totalCount);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadProblems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleMarkSolved = async (problemId) => {
    setMsg('');
    try {
      const res = await API.post(
        '/leetcode/complete',
        { problemId },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMsg(`+${res.data.coinsAwarded} coins earned!`);
      const user = JSON.parse(localStorage.getItem('user'));
      user.coins = (user.coins || 0) + res.data.coinsAwarded;
      localStorage.setItem('user', JSON.stringify(user));
      loadProblems();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to mark solved');
    }
  };

  const progressPercent = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <button className="db-nav-item" onClick={() => navigate('/student-dashboard')}>📊 Dashboard</button>
        <button className="db-nav-item db-nav-item--active">💻 Practice Hub</button>
        <button className="db-nav-item" onClick={() => navigate('/avatar-shop')}>🎭 Avatar Shop</button>
      </div>

      <div className="db-main">
        <div className="db-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <LeetCodeLogo size={34} />
            <div>
              <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>Practice Hub</h1>
              <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
                Solve coding problems, earn coins.
              </p>
            </div>
          </div>
        </div>

        <div className="db-card" style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <strong>{solvedCount} / {totalCount} solved</strong>
            <span style={{ color: 'var(--blue)', fontWeight: 700 }}>{progressPercent}%</span>
          </div>
          <div style={{ height: 10, background: 'var(--bg)', borderRadius: 6, overflow: 'hidden' }}>
            <div
              style={{
                height: '100%',
                width: `${progressPercent}%`,
                background: 'linear-gradient(90deg, #5A8CFF, #2F5FFF)',
                transition: 'width 0.4s ease',
              }}
            />
          </div>
        </div>

        {msg && (
          <div className="db-card" style={{ background: '#E5EBFF', border: 'none', color: 'var(--blue)', fontWeight: 600 }}>
            {msg}
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading problems...</p>
        ) : (
          problems.map((p) => {
            const diffStyle = DIFFICULTY_COLORS[p.difficulty];
            return (
              <div key={p.id} className="db-card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong style={{ fontSize: 15 }}>{p.title}</strong>
                    {p.solved && <span className="db-badge db-badge--green">✓ Solved</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 10px',
                        borderRadius: 20,
                        background: diffStyle.bg,
                        color: diffStyle.text,
                      }}
                    >
                      {p.difficulty}
                    </span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', padding: '3px 0' }}>{p.topic}</span>
                    <span style={{ fontSize: 11, color: 'var(--gold)', fontWeight: 700, padding: '3px 0' }}>🪙 {p.coins} coins</span>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer" className="db-btn db-btn--ghost" style={{ fontSize: 13, textDecoration: 'none' }}>
                    Solve ↗
                  </a>
                  {!p.solved && (
                    <button onClick={() => handleMarkSolved(p.id)} className="db-btn db-btn--primary" style={{ fontSize: 13 }}>
                      Mark Solved
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default LeetcodeHub;