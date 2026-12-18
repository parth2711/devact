import { useNavigate } from 'react-router-dom';
import Dashboard from './Dashboard';
import WorkspaceScene from '../components/WorkspaceScene';
import BorderGlow from '../components/reactbits/BorderGlow';
import SpecularButton from '../components/reactbits/SpecularButton';
import Magnet from '../components/reactbits/Magnet';

function WorkspacePreview() {
  const navigate = useNavigate();

  return (
    <div className="page dashboard-page tracker-workspace">
      <WorkspaceScene data={null} snapshots={[]} preview />
      <BorderGlow borderRadius={10} glowIntensity={0.38} fillOpacity={0.1}>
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
  );
}

export default function DashboardExperience({ preview = false }) {
  return preview ? <WorkspacePreview /> : <Dashboard />;
}
