import { useState } from 'react';
import { Link, useNavigate, Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import GithubIcon from '../components/GithubIcon';
import CursorGrid from '../components/reactbits/CursorGrid';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';

const OAUTH_ERRORS = {
  oauth_failed: 'GitHub authentication failed. Please try again or sign in with email.',
  oauth_unconfigured: 'GitHub OAuth is not configured on the server.',
};

function Login() {
  const [searchParams] = useSearchParams();
  const oauthError = OAUTH_ERRORS[searchParams.get('error')] || '';
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState(oauthError);
  const [loading, setLoading] = useState(false);
  const { login, user, loading: authLoading } = useAuth();
  const navigate = useNavigate();

  if (!authLoading && user) return <Navigate to="/dashboard" replace />;

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(formData.email, formData.password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.error
        || (typeof err.response?.data === 'string' ? err.response.data : 'Login failed');
      setError(typeof msg === 'string' ? msg.slice(0, 100) : 'Login failed');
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
                <SplitText text="DevAct Workspace" tag="h2" trigger="load" splitType="words" duration={0.4} delay={18} from={{ opacity: 0.15, y: 12 }} textAlign="left" mask />
                <p>Access your synced repositories, competitive programming ratings, practice queue, and daily journal.</p>
              </div>
              <ul className="auth-feature-list">
                <li>
                  <strong>GitHub &amp; Repository Visualizer</strong>
                  <span>Contribution calendar, repository metrics, and file tree exploration.</span>
                </li>
                <li>
                  <strong>Competitive Programming</strong>
                  <span>Codeforces ratings, LeetCode problem progress, and contest schedules.</span>
                </li>
                <li>
                  <strong>Daily Streaks &amp; Goals</strong>
                  <span>Automated daily snapshots and configurable activity targets.</span>
                </li>
              </ul>
            </div>
          </CursorGrid>
        </div>

        <div className="auth-form-panel">
          <h1>Sign in to your account</h1>
          <p className="auth-form-subtitle">
            Need an account? <Link to="/register">Create a workspace</Link>
          </p>

          {error && <p className="error-msg" role="alert">{error}</p>}

          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="email">Email</label>
              <input
                id="email" autoComplete="email" type="email" name="email"
                placeholder="you@example.com"
                value={formData.email} onChange={handleChange} required
              />
            </div>
            <div className="form-group">
              <label htmlFor="password" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Password</span>
                <Link to="/forgotpassword" className="forgot-link">Forgot password?</Link>
              </label>
              <input
                id="password" autoComplete="current-password" type="password" name="password"
                placeholder="Enter your password"
                value={formData.password} onChange={handleChange} required
              />
            </div>
            <SpecularButton
              type="submit"
              size="md"
              disabled={loading}
              style={{ width: '100%' }}
            >
              {loading ? 'Signing in...' : 'Sign In'}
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

export default Login;
