import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CursorGrid from '../components/reactbits/CursorGrid';
import DecryptedText from '../components/reactbits/DecryptedText';
import SpecularButton from '../components/reactbits/SpecularButton';
import Magnet from '../components/reactbits/Magnet';

function NotFound() {
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <div style={{ flex: 1, display: 'flex' }}>
      <CursorGrid
        cellSize={48}
        color="#3b82f6"
        gridColor="#27272a"
        gridOpacity={0.28}
        fillOpacity={0.07}
        radius={160}
        edgeFade={0.25}
      >
        <div className="page auth-page">
          <div style={{ textAlign: 'center', maxWidth: '420px' }}>
            <div style={{
              fontSize: '4.5rem',
              fontWeight: 600,
              fontFamily: 'var(--font-heading)',
              color: 'var(--text-primary)',
              lineHeight: 1,
              marginBottom: '0.75rem',
            }}>
              <DecryptedText text="404" animateOn="view" effect="scramble" speed={50} />
            </div>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 600, marginBottom: '0.65rem' }}>
              This page could not be found
            </h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.75rem', fontSize: '0.92rem' }}>
              The requested route does not exist or has been moved to another location.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <Magnet padding={40} magnetStrength={2}>
                <SpecularButton
                  type="button"
                  size="md"
                  onClick={() => navigate(user ? '/dashboard' : '/')}
                >
                  {user ? 'Return to dashboard' : 'Return to home page'}
                </SpecularButton>
              </Magnet>
            </div>
          </div>
        </div>
      </CursorGrid>
    </div>
  );
}

export default NotFound;
