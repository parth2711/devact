import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CursorGrid from '../components/reactbits/CursorGrid';
import BorderGlow from '../components/reactbits/BorderGlow';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import SplitText from '../components/reactbits/SplitText';

function OAuthCallback() {
  const navigate = useNavigate();
  const { loginWithOAuth } = useAuth();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        await loginWithOAuth();
        navigate('/dashboard');
      } catch {
        navigate('/login?error=oauth_failed');
      }
    };
    handleCallback();
  }, [navigate, loginWithOAuth]);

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
          <BorderGlow borderRadius={10} glowIntensity={0.4} fillOpacity={0.1}>
            <div className="auth-card" style={{ border: 'none', background: 'transparent', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem' }}>
              <SplitText
                text="Completing sign in"
                tag="h2"
                trigger="load"
                splitType="words"
                duration={0.4}
                delay={18}
                from={{ opacity: 0.15, y: 12 }}
                textAlign="center"
                mask
              />
              <LatticeLoader label="Verifying GitHub session" status="working" pattern="orbit" grid={3} />
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 }}>
                Synchronizing your workspace session...
              </p>
            </div>
          </BorderGlow>
        </div>
      </CursorGrid>
    </div>
  );
}

export default OAuthCallback;
