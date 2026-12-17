import Dashboard from './Dashboard';
import WorkspaceScene from '../components/WorkspaceScene';

function WorkspacePreview() {
  return (
    <div className="page dashboard-page tracker-workspace">
      <WorkspaceScene data={null} snapshots={[]} preview />
    </div>
  );
}

export default function DashboardExperience({ preview = false }) {
  return preview ? <WorkspacePreview /> : <Dashboard />;
}
