import { useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GithubIcon from '../components/GithubIcon';
import CursorGrid from '../components/reactbits/CursorGrid';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';

function Register() {
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  if (!authLoading && user) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(formData.name, formData.email, formData.password);
      navigate('/dashboard');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-split">
        <div className="auth-info-panel" style={{ padding: 0 }}>
          <CursorGrid
            cellSize={38}
            color="#3b82f6"
            gridColor="#27272a"
            gridOpacity={0.32}
            fillOpacity={0.08}
            radius={140}
            edgeFade={0.18}
          >
            <div style={{ padding: '2.75rem 2.5rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '2rem', height: '100%' }}>
              <div>
                <SplitText text="Create a DevAct workspace" tag="h2" trigger="load" splitType="words" duration={0.4} delay={18} from={{ opacity: 0.15, y: 12 }} textAlign="left" mask />
                <p>Connect your developer accounts to monitor contributions, ratings, and coding habits in one place.</p>
              </div>
              <ul className="auth-feature-list">
                <li>
                  <strong>Encrypted Credentials</strong>
                  <span>Third-party API tokens are stored using AES-256-CBC encryption.</span>
                </li>
                <li>
                  <strong>Automated Daily Sync</strong>
                  <span>Background jobs record daily snapshots for 30-day trend analysis.</span>
                </li>
                <li>
                  <strong>Public Profile Page</strong>
                  <span>Optionally share your engineering summary at a custom public URL.</span>
                </li>
              </ul>
            </div>
          </CursorGrid>
        </div>

        <div className="auth-form-panel">
          <h1>Create your workspace</h1>
          <p className="auth-form-subtitle">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>

          {error && <p className="error-msg" role="alert">{error}</p>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="name">Full Name</label>
              <input
                id="name" autoComplete="name" type="text" name="name"
                placeholder="Your name"
                value={formData.name} onChange={handleChange} required
              />
            </div>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email" autoComplete="email" type="email" name="email"
                placeholder="you@example.com"
                value={formData.email} onChange={handleChange} required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password">Password</label>
              <input
                id="password" autoComplete="new-password" type="password" name="password"
                placeholder="At least 6 characters"
                value={formData.password} onChange={handleChange} required minLength={6}
              />
            </div>
            <SpecularButton
              type="submit"
              size="md"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </SpecularButton>
          </form>

          <div className="auth-divider"><span>or</span></div>

          <a href="/api/auth/github" className="btn btn-secondary btn-full">
            <GithubIcon />
            Continue with GitHub
          </a>
        </div>
      </div>
    </div>
  );
}

export default Register;
