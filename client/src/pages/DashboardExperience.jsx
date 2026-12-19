import { useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Dashboard from './Dashboard';
import WorkspaceScene from '../components/WorkspaceScene';
import CubeRoomBackground from '../components/CubeRoomBackground';
import BorderGlow from '../components/reactbits/BorderGlow';
import SpecularButton from '../components/reactbits/SpecularButton';
import Magnet from '../components/reactbits/Magnet';
import useCubeScrollPlanes from '../hooks/useCubeScrollPlanes';

function WorkspacePreview() {
  const navigate = useNavigate();
  const contentRef = useRef(null);
  useCubeScrollPlanes(contentRef, true);

  return (
    <div className="page dashboard-page tracker-workspace cube-room-stage">
      <CubeRoomBackground />
      <div ref={contentRef} className="cube-room-content">
        <WorkspaceScene data={null} snapshots={[]} preview />
        <div data-cube-slot>
          <div data-cube-plane>
            <BorderGlow borderRadius={10} glowIntensity={0.38} fillOpacity={0.1} backgroundColor="rgba(15, 16, 21, 0.84)">
              <div
                style={{
                  padding: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1.25rem',
                }}
              >
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 600, marginBottom: '0.35rem' }}>
                    Connect your accounts to activate live telemetry
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: '58ch', margin: 0 }}>
                    Sign in with GitHub or create a workspace to populate repository trees, Codeforces ratings, LeetCode queues, and daily activity snapshots.
                  </p>
                </div>
                <Magnet padding={36} magnetStrength={1.8}>
                  <SpecularButton type="button" size="md" onClick={() => navigate('/register')}>
                    Create workspace
                  </SpecularButton>
                </Magnet>
              </div>
            </BorderGlow>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardExperience({ preview = false }) {
  return preview ? <WorkspacePreview /> : <Dashboard />;
}
