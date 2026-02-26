import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { authAPI } from '../utils/api';

const styles = {
  page: {
    minHeight: '100vh', background: '#080c14', display: 'flex',
    alignItems: 'center', justifyContent: 'center', padding: '24px',
    backgroundImage: 'linear-gradient(rgba(0,212,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.03) 1px, transparent 1px)',
    backgroundSize: '40px 40px',
  },
  card: {
    background: '#0e1420', border: '1px solid #1e2d4a', borderRadius: '20px',
    padding: '48px', width: '100%', maxWidth: '440px',
    animation: 'fadeIn 0.5s ease',
  },
  logo: {
    textAlign: 'center', marginBottom: '32px',
  },
  logoText: {
    fontSize: '24px', fontWeight: '800',
    background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
  },
  title: { fontSize: '28px', fontWeight: '800', marginBottom: '8px', color: '#e2e8f0' },
  sub: { fontSize: '14px', color: '#64748b', marginBottom: '32px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#94a3b8', marginBottom: '6px', display: 'block', fontFamily: "'JetBrains Mono', monospace" },
  input: {
    width: '100%', padding: '12px 16px', borderRadius: '10px',
    background: '#141c2e', border: '1px solid #1e2d4a', color: '#e2e8f0',
    fontSize: '15px', marginBottom: '20px', transition: 'border 0.2s',
    outline: 'none',
  },
  btn: {
    width: '100%', padding: '14px', borderRadius: '10px',
    background: 'linear-gradient(135deg, #00d4ff, #7c3aed)',
    color: '#fff', border: 'none', fontSize: '16px', fontWeight: '700',
    cursor: 'pointer', transition: 'all 0.2s', fontFamily: "'Syne', sans-serif",
  },
  link: { textAlign: 'center', marginTop: '24px', fontSize: '14px', color: '#64748b' },
  linkA: { color: '#00d4ff', textDecoration: 'none', fontWeight: '700' },
  divider: { height: '1px', background: '#1e2d4a', margin: '24px 0' },
};

export function LoginPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) { toast.error('Please fill all fields'); return; }
    setLoading(true);
    try {
      const { data } = await authAPI.login(form);
      localStorage.setItem('smartboard_token', data.token);
      localStorage.setItem('smartboard_user', JSON.stringify(data.user));
      toast.success(`Welcome back, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={{ fontSize: '40px', marginBottom: '8px' }}>🎯</div>
          <div style={styles.logoText}>AI Smart Board</div>
        </div>
        <h1 style={styles.title}>Welcome back</h1>
        <p style={styles.sub}>Login to access your classroom</p>
        <form onSubmit={handleSubmit}>
          <label style={styles.label}>Email Address</label>
          <input
            style={styles.input} type="email" placeholder="teacher@school.com"
            value={form.email} onChange={e => setForm({ ...form, email: e.target.value })}
            onFocus={e => e.target.style.borderColor = '#00d4ff'}
            onBlur={e => e.target.style.borderColor = '#1e2d4a'}
          />
          <label style={styles.label}>Password</label>
          <input
            style={styles.input} type="password" placeholder="Enter your password"
            value={form.password} onChange={e => setForm({ ...form, password: e.target.value })}
            onFocus={e => e.target.style.borderColor = '#00d4ff'}
            onBlur={e => e.target.style.borderColor = '#1e2d4a'}
          />
          <button style={{ ...styles.btn, opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
            {loading ? '⏳ Logging in...' : '🔐 Login to Dashboard'}
          </button>
        </form>
        <div style={styles.link}>
          Don't have an account? <Link to="/register" style={styles.linkA}>Register free</Link>
        </div>
        <div style={styles.divider} />
        <div style={styles.link}>
          <Link to="/student" style={{ ...styles.linkA, color: '#10b981' }}>🎓 Join as Student (no login needed)</Link>
        </div>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.password) { toast.error('Please fill all fields'); return; }
    if (form.password !== form.confirm) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const { data } = await authAPI.register({ name: form.name, email: form.email, password: form.password });
      localStorage.setItem('smartboard_token', data.token);
      localStorage.setItem('smartboard_user', JSON.stringify(data.user));
      toast.success(`Account created! Welcome, ${data.user.name}!`);
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed');
    } finally { setLoading(false); }
  };

  const field = (key, label, type = 'text', ph = '') => (
    <>
      <label style={styles.label}>{label}</label>
      <input
        style={styles.input} type={type} placeholder={ph}
        value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })}
        onFocus={e => e.target.style.borderColor = '#7c3aed'}
        onBlur={e => e.target.style.borderColor = '#1e2d4a'}
      />
    </>
  );

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={{ fontSize: '40px', marginBottom: '8px' }}>🚀</div>
          <div style={{ ...styles.logoText, background: 'linear-gradient(135deg, #7c3aed, #10b981)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Create Account</div>
        </div>
        <h1 style={styles.title}>Start teaching smarter</h1>
        <p style={styles.sub}>Create your free teacher account</p>
        <form onSubmit={handleSubmit}>
          {field('name', 'Full Name', 'text', 'Your full name')}
          {field('email', 'Email Address', 'email', 'teacher@school.com')}
          {field('password', 'Password', 'password', 'Min. 6 characters')}
          {field('confirm', 'Confirm Password', 'password', 'Repeat password')}
          <button style={{ ...styles.btn, background: 'linear-gradient(135deg, #7c3aed, #10b981)', opacity: loading ? 0.7 : 1 }} type="submit" disabled={loading}>
            {loading ? '⏳ Creating...' : '🎯 Create Free Account'}
          </button>
        </form>
        <div style={styles.link}>
          Already have an account? <Link to="/login" style={styles.linkA}>Login here</Link>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
