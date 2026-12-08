import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';
import WelcomeIllustration from '../assets/welcome.svg';

function Login() {
  const [isSignup, setIsSignup] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'student', teacherCode: '', gender: 'female' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isSignup) {
        await API.post('/auth/signup', form);
      }
      const res = await API.post('/auth/login', {
        email: form.email,
        password: form.password,
      });
      handleLoginSuccess(res.data);
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = (data) => {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    navigate(data.user.role === 'teacher' ? '/teacher-dashboard' : '/student-dashboard');
  };

  return (
    <>
      <div className="db-blob-bg" />

      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div style={{ width: '100%', maxWidth: 380 }}>
          <div
            style={{
              background: '#fff',
              borderRadius: 28,
              overflow: 'hidden',
              position: 'relative',
              boxShadow: '0 25px 60px rgba(0,0,0,0.4)',
            }}
          >
            {!isSignup ? (
              <>
                <div
                  style={{
                    background: 'var(--gold)',
                    height: 190,
                    overflow: 'hidden',
                    position: 'relative',
                  }}
                >
                  <img
                    src={WelcomeIllustration}
                    alt="Welcome"
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      height: '100%',
                      width: 'auto',
                      maxWidth: 'none',
                    }}
                  />
                </div>

                <div style={{ padding: '24px 28px 28px' }}>
                  <h1 style={{ fontSize: 24, fontWeight: 800, margin: '0 0 2px', color: 'var(--navy)' }}>
                    Welcome to DeeBuster
                  </h1>
                  <p style={{ margin: '0 0 20px', color: 'var(--text-muted)', fontSize: 13 }}>
                    Here you are logging in securely.
                  </p>

                  <form onSubmit={handleSubmit}>
                    <input
                      type="email"
                      name="email"
                      placeholder="Email"
                      value={form.email}
                      onChange={handleChange}
                      required
                      className="db-input"
                    />
                    <input
                      type="password"
                      name="password"
                      placeholder="Password"
                      value={form.password}
                      onChange={handleChange}
                      required
                      className="db-input"
                    />

                    {error && (
                      <div style={{ color: '#E23F5C', fontSize: 13, marginBottom: 12, fontWeight: 500 }}>
                        {error}
                      </div>
                    )}

                    <button type="submit" disabled={loading} className="db-btn db-btn--primary" style={{ width: '100%', marginBottom: 10 }}>
                      {loading ? 'Please wait...' : 'Login'}
                    </button>
                    <button type="button" onClick={() => setIsSignup(true)} className="db-btn db-btn--accent" style={{ width: '100%' }}>
                      Sign Up
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div style={{ position: 'relative', overflow: 'hidden' }}>
                <div style={{ position: 'absolute', inset: 0, overflow: 'hidden' }}>
                  <div className="db-corner-blob db-corner-blob--gold-tl" />
                  <div className="db-corner-blob db-corner-blob--blue-tl" />
                  <div className="db-corner-blob db-corner-blob--navy-br" />
                  <div className="db-corner-blob db-corner-blob--gold-br" />
                </div>

                <div style={{ position: 'relative', padding: '48px 28px 28px', textAlign: 'center' }}>
                  <h1 style={{ fontSize: 26, fontWeight: 800, margin: '0 0 2px', color: 'var(--navy)' }}>
                    Sign up
                  </h1>
                  <p style={{ margin: '0 0 24px', color: 'var(--text-muted)', fontSize: 13 }}>
                    Create an account, it's free
                  </p>

                  <form onSubmit={handleSubmit} style={{ textAlign: 'left' }}>
                    <label className="db-label">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      placeholder="e.g. Dheeksh Shetty"
                      value={form.name}
                      onChange={handleChange}
                      required
                      className="db-input"
                    />

                    <label className="db-label">Email</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="you@college.edu"
                      value={form.email}
                      onChange={handleChange}
                      required
                      className="db-input"
                    />

                    <label className="db-label">Password</label>
                    <input
                      type="password"
                      name="password"
                      placeholder="At least 6 characters"
                      value={form.password}
                      onChange={handleChange}
                      required
                      className="db-input"
                    />

                    <label className="db-label">Gender</label>
                    <select name="gender" value={form.gender} onChange={handleChange} className="db-input">
                      <option value="female">Female</option>
                      <option value="male">Male</option>
                    </select>

                    <label className="db-label">I am a</label>
                    <select name="role" value={form.role} onChange={handleChange} className="db-input">
                      <option value="student">Student</option>
                      <option value="teacher">Teacher</option>
                    </select>

                    {form.role === 'teacher' && (
                      <>
                        <label className="db-label">Teacher Access Code</label>
                        <input
                          type="password"
                          name="teacherCode"
                          placeholder="Enter the code given by your admin"
                          value={form.teacherCode}
                          onChange={handleChange}
                          required
                          className="db-input"
                        />
                      </>
                    )}

                    {error && (
                      <div style={{ color: '#E23F5C', fontSize: 13, marginBottom: 12, fontWeight: 500 }}>
                        {error}
                      </div>
                    )}

                    <button type="submit" disabled={loading} className="db-btn db-btn--accent" style={{ width: '100%' }}>
                      {loading ? 'Please wait...' : 'Sign Up'}
                    </button>
                  </form>

                  <p style={{ marginTop: 16, fontSize: 13, color: 'var(--text-muted)' }}>
                    Already have an account?{' '}
                    <button
                      onClick={() => setIsSignup(false)}
                      style={{ background: 'none', border: 'none', color: 'var(--blue)', cursor: 'pointer', fontWeight: 700, padding: 0 }}
                    >
                      Log in
                    </button>
                  </p>
                </div>
              </div>
            )}
          </div>

          <p style={{ textAlign: 'center', fontSize: 11, color: 'rgba(255,255,255,0.4)', marginTop: 16 }}>
            Illustration by{' '}
            <a href="https://storyset.com/people" target="_blank" rel="noopener noreferrer" style={{ color: 'rgba(255,255,255,0.5)' }}>
              Storyset
            </a>
          </p>
        </div>
      </div>
    </>
  );
}

export default Login;