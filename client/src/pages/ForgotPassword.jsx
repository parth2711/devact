import { useState } from 'react';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import CursorGrid from '../components/reactbits/CursorGrid';
import BorderGlow from '../components/reactbits/BorderGlow';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const { data } = await API.post('/auth/forgotpassword', { email });
      setMessage(data.message || 'Password reset link has been sent to your email.');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ flex: 1, display: 'flex' }}>
      <CursorGrid
        cellSize={44}
        color="#3b82f6"
        gridColor="#27272a"
        gridOpacity={0.28}
        fillOpacity={0.07}
        radius={160}
        edgeFade={0.22}
      >
        <div className="page auth-page">
          <BorderGlow borderRadius={10} glowIntensity={0.4} fillOpacity={0.1} style={{ width: '100%', maxWidth: '440px' }}>
            <div className="auth-card" style={{ border: 'none', background: 'transparent' }}>
              <div style={{ textAlign: 'center', marginBottom: '0.75rem' }}>
                <SplitText
                  text="Forgot Password"
                  tag="h2"
                  trigger="load"
                  splitType="words"
                  duration={0.4}
                  delay={18}
                  from={{ opacity: 0.15, y: 12 }}
                  textAlign="center"
                  mask
                />
              </div>
              <p style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', textAlign: 'center', fontSize: '0.9rem' }}>
                Enter your email address to receive a password reset link.
              </p>

              {message && <p className="success-msg">{message}</p>}
              {error && <p className="error-msg">{error}</p>}

              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label htmlFor="email">Email</label>
                  <input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
                <SpecularButton type="submit" size="md" disabled={loading} style={{ width: '100%' }}>
                  {loading ? 'Sending...' : 'Send Reset Link'}
                </SpecularButton>
              </form>
              <p className="auth-switch" style={{ marginTop: '1.5rem' }}>
                Remember your password? <Link to="/login">Sign in</Link>
              </p>
            </div>
          </BorderGlow>
        </div>
      </CursorGrid>
    </div>
  );
}

export default ForgotPassword;
