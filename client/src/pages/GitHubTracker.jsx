import ContributionCalendar from '../components/ContributionCalendar';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { AlertTriangle, Star, GitFork, Upload, GitPullRequest, Bug, PlusCircle, Trash2, MessageSquare, Bookmark } from 'lucide-react';
import { GitHubSkeleton } from '../components/SkeletonLoaders';
import SplitText from '../components/reactbits/SplitText';
import Counter from '../components/reactbits/Counter';
import AnimatedList from '../components/reactbits/AnimatedList';
import BorderGlow from '../components/reactbits/BorderGlow';
import SpecularButton from '../components/reactbits/SpecularButton';

function GitHubTracker() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [repos, setRepos] = useState([]);
  const [activity, setActivity] = useState([]);
  const [contributions, setContributions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user?.githubUsername) {
      setLoading(false);
      return;
    }
    fetchGitHubData();
  }, [user]);

  const fetchGitHubData = async () => {
    try {
      const [statsRes, reposRes, activityRes, contribRes] = await Promise.allSettled([
        API.get('/github/stats'),
        API.get('/github/repos'),
        API.get('/github/activity'),
        API.get('/github/contributions'),
      ]);
      const anyFulfilled = [statsRes, reposRes, activityRes, contribRes].some(r => r.status === 'fulfilled');
      if (!anyFulfilled) {
        const firstErr = [statsRes, reposRes, activityRes, contribRes].find(r => r.status === 'rejected')?.reason;
        setError(firstErr?.response?.data?.message || 'Failed to fetch GitHub data');
      } else {
        setError('');
      }
      if (statsRes.status === 'fulfilled') setStats(statsRes.value.data);
      if (reposRes.status === 'fulfilled') setRepos(reposRes.value.data);
      if (activityRes.status === 'fulfilled') setActivity(activityRes.value.data);
      if (contribRes.status === 'fulfilled') setContributions(contribRes.value.data);
    } catch {
      setError('Failed to fetch GitHub data');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <GitHubSkeleton />;
  }

  if (!user?.githubUsername) {
    return (
      <div className="page github-page">
        <div className="empty-state">
          <h2>Connect your GitHub account</h2>
          <p>Add your GitHub username in profile settings to start tracking repositories and contributions.</p>
          <Link to="/profile" className="btn btn-primary">Open Profile Settings</Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page github-page">
        <div className="empty-state">
          <h2><AlertTriangle size={20} style={{ verticalAlign: 'text-bottom', marginRight: '8px', color: 'var(--error)' }} />Unable to load GitHub data</h2>
          <p>{error}</p>
          <SpecularButton type="button" size="sm" onClick={fetchGitHubData}>Retry</SpecularButton>
        </div>
      </div>
    );
  }

  return (
    <div className="page github-page">
      <SplitText
        text="GitHub Tracker"
        tag="h1"
        className="page-title"
        trigger="load"
        splitType="words"
        duration={0.4}
        delay={18}
        from={{ opacity: 0.15, y: 12 }}
        textAlign="left"
        mask
      />

      {contributions && (
        <div style={{ marginBottom: '1.5rem' }}>
          <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
            <ContributionCalendar data={contributions} />
          </BorderGlow>
        </div>
      )}

      {stats && (
        <div className="metric-strip">
          <div className="metric-cell">
            <span className="stat-value"><Counter value={stats.publicRepos || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
            <span className="stat-label">Public repositories</span>
          </div>
          <div className="metric-cell">
            <span className="stat-value"><Counter value={stats.followers || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
            <span className="stat-label">Followers</span>
          </div>
          <div className="metric-cell">
            <span className="stat-value"><Counter value={stats.following || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
            <span className="stat-label">Following</span>
          </div>
          <div className="metric-cell">
            <span className="stat-value">{new Date(stats.createdAt).getFullYear()}</span>
            <span className="stat-label">Joined GitHub</span>
          </div>
        </div>
      )}

      <div className="github-layout">
        <section className="github-section">
          <h3>Repositories</h3>
          <AnimatedList
            items={repos.slice(0, 8)}
            animation="slide"
            theme="dark"
            width="100%"
            maxHeight={460}
            frame
            showGradients
            accentColor="#3b82f6"
            onItemSelect={(repo) => {
              if (repo?.url) window.open(repo.url, '_blank', 'noopener,noreferrer');
            }}
            renderItem={(repo) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', width: '100%' }}>
                <div className="repo-header" style={{ marginBottom: 0 }}>
                  <span className="repo-name">{repo.name}</span>
                  {repo.language && <span className="repo-lang">{repo.language}</span>}
                </div>
                {repo.description && <p className="repo-desc" style={{ marginBottom: 0 }}>{repo.description}</p>}
                <div className="repo-meta">
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><Star size={13} /> {repo.stars}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}><GitFork size={13} /> {repo.forks}</span>
                  <span>Updated {new Date(repo.updatedAt).toLocaleDateString()}</span>
                </div>
              </div>
            )}
          />
        </section>

        <section className="github-section">
          <h3>Recent activity</h3>
          {activity.length === 0 ? (
            <div className="structured-list">
              <div className="structured-row">
                <p className="text-muted">No recent public events found.</p>
              </div>
            </div>
          ) : (
            <AnimatedList
              items={activity.slice(0, 10)}
              animation="fade"
              theme="dark"
              width="100%"
              maxHeight={460}
              frame
              showGradients
              accentColor="#3b82f6"
              renderItem={(event) => (
                <div className="activity-info">
                  <span className="activity-icon">{getEventIcon(event.type)}</span>
                  <span className="activity-text">
                    <span className="activity-action">
                      {event.payload.action || event.type.replace('Event', '')}
                    </span>{' '}
                    <span className="activity-repo">{event.repo}</span>
                  </span>
                  <span className="activity-time">{timeAgo(event.createdAt)}</span>
                </div>
              )}
            />
          )}
        </section>
      </div>
    </div>
  );
}

function getEventIcon(type) {
  const icons = {
    PushEvent: <Upload size={15} style={{ color: 'var(--accent-hover)' }} />,
    PullRequestEvent: <GitPullRequest size={15} style={{ color: '#22c55e' }} />,
    IssuesEvent: <Bug size={15} style={{ color: '#ef4444' }} />,
    CreateEvent: <PlusCircle size={15} style={{ color: 'var(--accent)' }} />,
    WatchEvent: <Star size={15} style={{ color: '#eab308' }} />,
    ForkEvent: <GitFork size={15} style={{ color: '#a1a1aa' }} />,
    DeleteEvent: <Trash2 size={15} style={{ color: '#71717a' }} />,
    IssueCommentEvent: <MessageSquare size={15} style={{ color: '#38bdf8' }} />,
  };
  return icons[type] || <Bookmark size={15} />;
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default GitHubTracker;
