import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

function AvatarShop() {
  const navigate = useNavigate();
  const token = localStorage.getItem('token');
  const [coins, setCoins] = useState(0);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');

  const loadShop = () => {
    API.get('/avatar/shop', { headers: { Authorization: `Bearer ${token}` } })
      .then((res) => {
        setCoins(res.data.coins);
        setItems(res.data.items);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    loadShop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnlock = async (seed) => {
    setMsg('');
    try {
      const res = await API.post('/avatar/unlock', { seed }, { headers: { Authorization: `Bearer ${token}` } });
      setMsg('Unlocked and equipped!');
      const user = JSON.parse(localStorage.getItem('user'));
      user.coins = res.data.coins;
      user.avatarSeed = res.data.avatarSeed;
      localStorage.setItem('user', JSON.stringify(user));
      loadShop();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to unlock');
    }
  };

  const handleEquip = async (seed) => {
    setMsg('');
    try {
      const res = await API.post('/avatar/equip', { seed }, { headers: { Authorization: `Bearer ${token}` } });
      const user = JSON.parse(localStorage.getItem('user'));
      user.avatarSeed = res.data.avatarSeed;
      localStorage.setItem('user', JSON.stringify(user));
      loadShop();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to equip');
    }
  };

  return (
    <div className="db-shell">
      <div className="db-sidebar">
        <div className="db-sidebar-logo">🛡️ DeeBuster</div>
        <button className="db-nav-item" onClick={() => navigate('/student-dashboard')}>📊 Dashboard</button>
        <button className="db-nav-item db-nav-item--active">🎭 Avatar Shop</button>
      </div>

      <div className="db-main">
        <div className="db-topbar">
          <div>
            <h1 style={{ fontSize: 24, fontWeight: 800, margin: 0, color: 'var(--navy)' }}>Avatar Shop</h1>
            <p style={{ color: 'var(--text-muted)', fontSize: 14, margin: '4px 0 0' }}>
              Spend coins to unlock new looks.
            </p>
          </div>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'var(--gold)',
              padding: '8px 16px',
              borderRadius: 999,
            }}
          >
            <span style={{ fontSize: 16 }}>🪙</span>
            <span style={{ fontWeight: 800, color: 'var(--navy)' }}>{coins} coins</span>
          </div>
        </div>

        {msg && (
          <div className="db-card" style={{ background: '#FFF3D6', border: 'none', color: '#8a6a10', fontWeight: 600 }}>
            {msg}
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Loading shop...</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 16 }}>
            {items.map((item) => (
              <div key={item.seed} className="db-card" style={{ textAlign: 'center', position: 'relative' }}>
                {item.equipped && (
                  <span className="db-badge db-badge--green" style={{ position: 'absolute', top: 10, right: 10 }}>
                    EQUIPPED
                  </span>
                )}
                <img
                  src={`https://api.dicebear.com/9.x/adventurer/svg?seed=${item.seed}`}
                  alt={item.name}
                  style={{
                    width: 80,
                    height: 80,
                    borderRadius: '50%',
                    background: '#F4F6FB',
                    padding: 6,
                    opacity: item.unlocked ? 1 : 0.35,
                    filter: item.unlocked ? 'none' : 'grayscale(60%)',
                  }}
                />
                <div style={{ fontWeight: 700, marginTop: 10 }}>{item.name}</div>

                {item.unlocked ? (
                  item.equipped ? (
                    <button className="db-btn db-btn--ghost" style={{ marginTop: 10, width: '100%', fontSize: 13 }} disabled>
                      Equipped
                    </button>
                  ) : (
                    <button
                      className="db-btn db-btn--accent"
                      style={{ marginTop: 10, width: '100%', fontSize: 13 }}
                      onClick={() => handleEquip(item.seed)}
                    >
                      Equip
                    </button>
                  )
                ) : (
                  <button
                    className="db-btn db-btn--primary"
                    style={{ marginTop: 10, width: '100%', fontSize: 13 }}
                    disabled={coins < item.cost}
                    onClick={() => handleUnlock(item.seed)}
                  >
                    🪙 {item.cost} to unlock
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AvatarShop;