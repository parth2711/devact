import RepositoryTree from '../components/RepositoryTree';
import OptionWheel from '../components/reactbits/OptionWheel';
import Counter from '../components/reactbits/Counter';
import SpecularButton from '../components/reactbits/SpecularButton';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import BorderGlow from '../components/reactbits/BorderGlow';
import SplitText from '../components/reactbits/SplitText';
import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import ReactMarkdown from 'react-markdown';
import { Globe, Lock, Cpu } from 'lucide-react';
import { RepoVisualizerSkeleton, RepoDetailSkeleton } from '../components/SkeletonLoaders';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';

const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
  Java: '#b07219', 'C++': '#f34b7d', C: '#555555', Go: '#00ADD8',
  Rust: '#dea584', Ruby: '#701516', PHP: '#4F5D95', Swift: '#F05138',
  Kotlin: '#A97BFF', HTML: '#e34c26', CSS: '#563d7c', Shell: '#89e051',
};

function formatBytes(bytes) {
  if (bytes === null || bytes === undefined || Number.isNaN(bytes)) return 'Unavailable';
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getColor(lang) {
  return LANG_COLORS[lang] || '#60a5fa';
}

function RepoVisualizer() {
  const { user } = useAuth();
  const [repos, setRepos] = useState([]);
  const [selectedRepo, setSelectedRepo] = useState(null);
  const [wheelRevision, setWheelRevision] = useState(0);
  const [repoDetails, setRepoDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [generatingAI, setGeneratingAI] = useState(false);
  const [aiFeedback, setAiFeedback] = useState('');
  const [error, setError] = useState('');
  const [detailsError, setDetailsError] = useState('');

  const fetchRepos = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await API.get('/repos');
      setRepos(res.data);
      if (res.data.length > 0) setSelectedRepo(res.data[0]);
    } catch (err) {
      const msg = err.response?.data?.message
        || (!err.response ? 'Unable to reach the DevAct API server on port 5000. Ensure the backend server is running and try again.' : 'Failed to fetch repositories');
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchRepoDetails = useCallback(async (repo) => {
    setDetailsLoading(true);
    setDetailsError('');
    setAiFeedback('');
    try {
      const owner = user.githubUsername;
      const res = await API.get(`/repos/${owner}/${repo.name}`);
      setRepoDetails({ ...repo, ...res.data });
    } catch (err) {
      setDetailsError(err.response?.data?.message || 'Failed to load repository details');
    } finally {
      setDetailsLoading(false);
    }
  }, [user?.githubUsername]);

  useEffect(() => {
    if (!user?.githubUsername) {
      setLoading(false);
      return;
    }
    fetchRepos();
  }, [user, fetchRepos]);

  useEffect(() => {
    if (selectedRepo) fetchRepoDetails(selectedRepo);
  }, [selectedRepo, fetchRepoDetails]);

  const generateAIFeedback = async () => {
    setGeneratingAI(true);
    setAiFeedback('');
    try {
      const owner = user.githubUsername;
      const res = await API.post(`/repos/${owner}/${selectedRepo.name}/feedback`);
      setAiFeedback(res.data.feedback);
    } catch (err) {
      setAiFeedback(
        err.response?.data?.message ||
          'Failed to generate repository feedback. Check server configuration and logs.'
      );
    } finally {
      setGeneratingAI(false);
    }
  };

  const repoNames = useMemo(() => repos.map(r => r.name), [repos]);
  const selectedIndex = useMemo(() => {
    const idx = repos.findIndex(r => r.id === selectedRepo?.id);
    return idx >= 0 ? idx : 0;
  }, [repos, selectedRepo]);

  if (loading) return <RepoVisualizerSkeleton />;

  if (!user?.githubUsername) {
    return (
      <div className="page repo-page">
        <div className="empty-state">
          <h2>Connect your GitHub account</h2>
          <p>Add your GitHub username in profile settings to inspect repositories and commit frequency.</p>
          <Link to="/profile" className="btn btn-primary">Open Profile Settings</Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page repo-page">
        <div className="empty-state">
          <h2>Could not load repositories</h2>
          <p>{error}</p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <SpecularButton type="button" size="sm" onClick={fetchRepos}>
              Retry
            </SpecularButton>
            <Link to="/profile" className="btn">Open Profile Settings</Link>
          </div>
        </div>
      </div>
    );
  }

  let activityData = [];
  if (repoDetails?.activity?.all) {
    activityData = repoDetails.activity.all.map((count, i) => ({
      week: `Week ${i + 1}`,
      commits: count
    }));
  }

  let languageData = [];
  if (repoDetails?.languages) {
    const totalBytes = Object.values(repoDetails.languages).reduce((a, b) => a + b, 0);
    languageData = Object.entries(repoDetails.languages)
      .map(([name, bytes]) => ({
        name,
        value: Math.round((bytes / totalBytes) * 100),
      }))
      .filter(l => l.value > 0);
  }

  return (
    <div className="page repo-page">
      <SplitText
        text="Repository Visualizer"
        tag="h1"
        className="page-title"
        splitType="words"
        trigger="load"
        duration={0.4}
        delay={18}
        from={{ opacity: 0.15, y: 12 }}
        textAlign="left"
        mask
      />

      {repos.length === 0 ? (
        <div className="empty-state">
          <h2>No repositories synced yet</h2>
          <p>Sync your GitHub account from the dashboard or retry fetching your public repositories.</p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
            <SpecularButton type="button" size="sm" onClick={fetchRepos}>
              Refresh repositories
            </SpecularButton>
            <Link to="/profile" className="btn btn-secondary btn-sm">Open Profile Settings</Link>
          </div>
        </div>
      ) : (
        <BorderGlow
          borderRadius={10}
          glowIntensity={0.42}
          fillOpacity={0.1}
          className="repo-wheel-shell"
        >
          <div
            style={{
              padding: '1.35rem 1.5rem',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
              alignItems: 'center',
            }}
          >
            <div
              style={{
                height: '200px',
                borderRadius: 'var(--r-sm)',
                background: 'var(--bg-base)',
                border: '1px solid var(--border)',
                overflow: 'hidden',
              }}
            >
              <OptionWheel
                key={wheelRevision}
                items={repoNames}
                defaultSelected={selectedIndex}
                textColor="#71717a"
                activeColor="#fafafa"
                side="left"
                fontSize={1.3}
                spacing={1.85}
                curve={0.55}
                tilt={5}
                blur={1.1}
                fade={0.28}
                minOpacity={0.14}
                inset={24}
                draggable
                onChange={(index) => {
                  const match = repos[index];
                  if (match && match.id !== selectedRepo?.id) {
                    setSelectedRepo(match);
                  }
                }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div>
                <h2 className="chart-title" style={{ marginBottom: '0.35rem' }}>Active repository</h2>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>
                  Scroll, drag, or use the arrow keys on the wheel to switch between your {repos.length} synced repositories, or choose directly below.
                </p>
              </div>
              <div className="repo-selector" style={{ marginBottom: 0, maxWidth: '100%' }}>
                <select
                  className="form-input"
                  aria-label="Select repository"
                  value={selectedRepo?.id || ''}
                  onChange={(e) => {
                    const r = repos.find(item => item.id === Number(e.target.value));
                    if (r) {
                      setSelectedRepo(r);
                      setWheelRevision(v => v + 1);
                    }
                  }}
                >
                  {repos.map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </BorderGlow>
      )}

      {detailsLoading ? (
        <RepoDetailSkeleton />
      ) : detailsError ? (
        <div className="repo-panel" style={{ marginTop: '1.25rem' }}>
          <p className="text-muted" style={{ marginBottom: '0.75rem' }}>{detailsError}</p>
          <SpecularButton type="button" onClick={() => selectedRepo && fetchRepoDetails(selectedRepo)} size="sm">
            Retry details
          </SpecularButton>
        </div>
      ) : repoDetails ? (
        <>
          <div className="metric-strip" style={{ marginTop: '1.5rem' }}>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={repoDetails.stars || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Stars</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={repoDetails.forks || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Forks</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={repoDetails.watchers || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Watchers</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={repoDetails.openIssues || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Open issues</span>
            </div>
          </div>

          <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
            <div className="repo-panel" style={{ marginBottom: 0, border: 'none', background: 'transparent' }}>
              <h2 className="chart-title">Repository details</h2>
            {repoDetails.description && <p className="text-muted" style={{ marginBottom: '1rem' }}>{repoDetails.description}</p>}

            {repoDetails.topics?.length > 0 && (
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                {repoDetails.topics.map(topic => (
                  <span key={topic} className="badge">#{topic}</span>
                ))}
              </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.85rem', fontSize: '0.875rem', color: 'var(--text-secondary)' }}>
              <div><strong style={{ color: 'var(--text-primary)' }}>Size:</strong> {repoDetails.size != null ? formatBytes(repoDetails.size * 1024) : 'Unavailable (cached)'}</div>
              <div><strong style={{ color: 'var(--text-primary)' }}>Default branch:</strong> {repoDetails.defaultBranch}</div>
              <div><strong style={{ color: 'var(--text-primary)' }}>Created:</strong> {new Date(repoDetails.createdAt).toLocaleDateString()}</div>
              <div><strong style={{ color: 'var(--text-primary)' }}>Updated:</strong> {new Date(repoDetails.updatedAt).toLocaleDateString()}</div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Visibility:</strong>{' '}
                {repoDetails.isPrivate
                  ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Private <Lock size={13} /></span>
                  : <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>Public <Globe size={13} /></span>}
              </div>
              <div>
                <a href={repoDetails.url} target="_blank" rel="noopener noreferrer">
                  View repository on GitHub
                </a>
              </div>
            </div>

            <div style={{ marginTop: '1.35rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
              <SpecularButton
                type="button"
                size="sm"
                onClick={generateAIFeedback}
                disabled={generatingAI}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Cpu size={15} />
                  {generatingAI ? 'Analyzing repository...' : 'Analyze repository architecture'}
                </span>
              </SpecularButton>
              {generatingAI && (
                <LatticeLoader label="Evaluating architecture" status="working" pattern="orbit" grid={3} />
              )}
            </div>
            </div>
          </BorderGlow>

          {aiFeedback && (
            <div style={{ marginTop: '1.25rem' }}>
              <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
                <div className="repo-panel" style={{ marginBottom: 0, border: 'none', background: 'transparent' }}>
                  <h2 className="chart-title">Architecture feedback</h2>
                  <div className="ai-markdown">
                    <ReactMarkdown>{aiFeedback}</ReactMarkdown>
                  </div>
                  <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: '1rem' }}>
                    Generated on demand, not stored, based on public repository metadata.
                  </p>
                </div>
              </BorderGlow>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: languageData.length > 0 ? 'minmax(0, 1.4fr) minmax(0, 1fr)' : '1fr', gap: '1.25rem', marginTop: '1.25rem' }}>
            <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
              <div className="repo-panel" style={{ height: '300px', display: 'flex', flexDirection: 'column', marginBottom: 0, border: 'none', background: 'transparent' }}>
              <h2 className="chart-title">Commit activity (last 52 weeks)</h2>
              <div style={{ flex: 1, minHeight: 0 }}>
                {activityData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={activityData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorCommits" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="week" stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                      <YAxis stroke="#71717a" fontSize={11} tickLine={false} axisLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '6px' }}
                        itemStyle={{ color: '#fafafa' }}
                      />
                      <Area type="monotone" dataKey="commits" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCommits)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.84rem', padding: '0 1rem' }}>
                    {repoDetails.fromCache
                      ? 'Showing cached repository summary because live GitHub API quota is exhausted or token needs renewal. Reconnect GitHub in Profile or update GITHUB_TOKEN.'
                      : 'GitHub has not published 52-week participation stats for this repository yet.'}
                  </div>
                )}
              </div>
              </div>
            </BorderGlow>

            {languageData.length > 0 && (
              <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
                <div className="repo-panel" style={{ height: '300px', display: 'flex', flexDirection: 'column', marginBottom: 0, border: 'none', background: 'transparent' }}>
                <h2 className="chart-title">Languages</h2>
                <div style={{ flex: 1, minHeight: 0 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={languageData}
                        cx="50%"
                        cy="50%"
                        innerRadius={56}
                        outerRadius={78}
                        paddingAngle={3}
                        dataKey="value"
                        stroke="none"
                      >
                        {languageData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={getColor(entry.name)} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(value) => `${value}%`}
                        contentStyle={{ backgroundColor: '#18181b', border: '1px solid rgba(255,255,255,0.14)', borderRadius: '6px' }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                </div>
              </BorderGlow>
            )}
          </div>

          {repoDetails.tree && (
            <div style={{ marginTop: '1.25rem' }}>
              <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
                <div className="repo-panel" style={{ maxHeight: '400px', overflowY: 'auto', marginBottom: 0, border: 'none', background: 'transparent' }}>
                  <h2 className="chart-title">Repository structure</h2>
                  <RepositoryTree key={repoDetails.name} tree={repoDetails.tree} />
                </div>
              </BorderGlow>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

export default RepoVisualizer;
