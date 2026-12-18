import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';
import CursorGrid from '../components/reactbits/CursorGrid';
import BorderGlow from '../components/reactbits/BorderGlow';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';

function ResetPassword() {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const { token } = useParams();
  const navigate = useNavigate();
  const { loginWithOAuth } = useAuth();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      return setError('Passwords do not match');
    }

    setLoading(true);

    try {
      await API.put(`/auth/resetpassword/${token}`, { password });
      setSuccess(true);

      await loginWithOAuth();
      setTimeout(() => navigate('/dashboard'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid or expired token.');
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
              <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
                <SplitText
                  text="Reset Password"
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

              {success ? (
                <div style={{ textAlign: 'center' }}>
                  <p className="success-msg" style={{ marginBottom: '1.5rem' }}>
                    Password reset successful. Redirecting to dashboard...
                  </p>
                  <SpecularButton type="button" size="md" onClick={() => navigate('/dashboard')} style={{ width: '100%' }}>
                    Go to Dashboard
                  </SpecularButton>
                </div>
              ) : (
                <form onSubmit={handleSubmit}>
                  {error && <p className="error-msg">{error}</p>}

                  <div className="form-group">
                    <label htmlFor="password">New Password</label>
                    <input
                      id="password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="confirmPassword">Confirm Password</label>
                    <input
                      id="confirmPassword"
                      type="password"
                      placeholder="Re-enter password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <SpecularButton type="submit" size="md" disabled={loading} style={{ width: '100%' }}>
                    {loading ? 'Resetting...' : 'Reset Password'}
                  </SpecularButton>
                </form>
              )}
            </div>
          </BorderGlow>
        </div>
      </CursorGrid>
    </div>
  );
}

export default ResetPassword;
