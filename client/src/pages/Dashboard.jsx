import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { Github, Code2, BarChart2, Flame, Plus, Trash2, Check, Trophy, FileEdit, BookOpen } from 'lucide-react';
import WorkspaceScene from '../components/WorkspaceScene';
import Counter from '../components/reactbits/Counter';
import SpringCheck from '../components/reactbits/SpringCheck';
import SquishSwitch from '../components/reactbits/SquishSwitch';
import SpecularButton from '../components/reactbits/SpecularButton';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import BorderGlow from '../components/reactbits/BorderGlow';
import './TrackerWorkspace.css';
import { DashboardSkeleton } from '../components/SkeletonLoaders';

function StreakWidget() {
  const [streak, setStreak] = useState(null);
  useEffect(() => {
    API.get('/streak').then(r => setStreak(r.data)).catch(() => null);
  }, []);
  if (!streak) return null;
  return (
    <div className="dashboard-card" style={{ border: 'none', background: 'transparent', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.15rem', gap: '1rem', flexWrap: 'wrap' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1rem', fontWeight: 600 }}>
          <Flame size={17} style={{ color: streak.currentStreak > 0 ? '#f97316' : 'var(--text-muted)' }} />
          Coding Streak
        </h3>
        <div style={{ display: 'flex', gap: '1.5rem', textAlign: 'right' }}>
          {[
            ['Current', streak.currentStreak, streak.currentStreak > 0 ? '#f97316' : '#a1a1aa'],
            ['Best', streak.longestStreak, '#a1a1aa'],
            ['Total Days', streak.totalActiveDays, '#a1a1aa'],
          ].map(([label, val, color]) => (
            <div key={label}>
              <div style={{ lineHeight: 1 }}>
                <Counter value={val || 0} fontSize={22} fontWeight={600} color={color} />
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
        {streak.last52.map(({ date, active }) => (
          <div key={date} title={date} style={{ width: '11px', height: '11px', borderRadius: '2px', background: active ? '#f97316' : 'rgba(255,255,255,0.06)', flexShrink: 0 }} />
        ))}
      </div>
      {!streak.activeToday && (
        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.85rem' }}>
          No activity recorded today. Push a commit, submit a solution, or log coding hours to extend your streak.
        </p>
      )}
    </div>
  );
}

const GOAL_PRESETS = [
  { label: 'Solve 1 LC problem', type: 'lc_solved', target: 1 },
  { label: 'Solve 2 LC problems', type: 'lc_solved', target: 2 },
  { label: 'Submit on CF', type: 'cf_submitted', target: 1 },
  { label: 'Code for 2h (Waka)', type: 'waka_hours', target: 2 },
  { label: 'Code for 4h (Waka)', type: 'waka_hours', target: 4 },
  { label: 'Make 3 GitHub commits', type: 'github_commits', target: 3 },
];

function GoalsWidget() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [customLabel, setCustomLabel] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    API.get('/goals').then(r => setGoals(r.data.goals || [])).catch(() => null).finally(() => setLoading(false));
  }, []);

  const persist = async (list) => {
    const payload = list.map(({ id, label, type, target }) => ({ id, label, type, target, enabled: true }));
    await API.put('/goals', { goals: payload }).catch(() => null);
  };

  const addPreset = async (preset) => {
    const g = { id: crypto.randomUUID(), label: preset.label, type: preset.type, target: preset.target, current: 0, done: false };
    const updated = [...goals, g];
    setGoals(updated);
    setAdding(false);
    await persist(updated);
  };

  const addCustom = async () => {
    if (!customLabel.trim()) return;
    const g = { id: crypto.randomUUID(), label: customLabel.trim(), type: 'custom', target: 1, current: 0, done: false };
    const updated = [...goals, g];
    setGoals(updated);
    setCustomLabel('');
    setAdding(false);
    await persist(updated);
  };

  const removeGoal = async (id) => {
    const u = goals.filter(g => g.id !== id);
    setGoals(u);
    await persist(u);
  };

  const toggleDone = async (id) => {
    setGoals(goals.map(g => g.id === id ? { ...g, done: !g.done } : g));
    try {
      await API.patch(`/goals/${id}/toggle`);
    } catch {
      setGoals(goals.map(g => g.id === id ? { ...g, done: !g.done } : g));
    }
  };

  const doneCount = goals.filter(g => g.done || (g.type !== 'custom' && (g.current || 0) >= g.target)).length;
  const allDone = goals.length > 0 && doneCount === goals.length;

  if (loading) return null;

  return (
    <div className="dashboard-card" style={{ border: 'none', background: 'transparent', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
        <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1rem', fontWeight: 600 }}>
          <Trophy size={17} style={{ color: allDone ? 'var(--success)' : 'var(--accent)' }} />
          Daily Goals
          {goals.length > 0 && (
            <span className={`badge ${allDone ? 'badge-connected' : ''}`}>
              {doneCount}/{goals.length}
            </span>
          )}
        </h3>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => { setAdding(!adding); setTimeout(() => inputRef.current?.focus(), 50); }}
        >
          <Plus size={13} /> Add
        </button>
      </div>

      {goals.length === 0 && !adding && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0.75rem 0' }}>
          No goals configured yet. Add a preset or custom target to track daily progress.
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: adding ? '1rem' : 0 }}>
        {goals.map((g) => {
          const pct = g.type === 'custom' ? (g.done ? 100 : 0) : Math.min(100, Math.round(((g.current || 0) / g.target) * 100));
          const isDone = g.done || pct >= 100;
          return (
            <div
              key={g.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                padding: '0.6rem 0.75rem',
                background: 'var(--bg-base)',
                borderRadius: 'var(--r-sm)',
                border: `1px solid ${isDone ? 'rgba(34, 197, 94, 0.3)' : 'var(--border)'}`,
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <SpringCheck
                  checked={isDone}
                  onChange={() => g.type === 'custom' && toggleDone(g.id)}
                  disabled={g.type !== 'custom'}
                  label={g.label}
                  color="#22c55e"
                  fillColor="#22c55e"
                  checkColor="#09090b"
                  boxSize={18}
                  fontSize={13.5}
                />
                {g.type !== 'custom' && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.35rem', paddingLeft: '28px' }}>
                    <div style={{ flex: 1, height: '3px', background: 'var(--border)', borderRadius: '2px' }}>
                      <div style={{ width: `${pct}%`, height: '100%', background: isDone ? 'var(--success)' : 'var(--accent)', borderRadius: '2px' }} />
                    </div>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0, fontFamily: 'var(--font-mono)' }}>{g.current || 0}/{g.target}</span>
                  </div>
                )}
              </div>
              <button type="button" onClick={() => removeGoal(g.id)} aria-label="Remove goal" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.15rem', flexShrink: 0 }}>
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {adding && (
        <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', padding: '0.9rem' }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginBottom: '0.6rem', fontWeight: 500 }}>Preset targets</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {GOAL_PRESETS.map(p => (
              <button
                type="button"
                key={p.label}
                onClick={() => addPreset(p)}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: '0.76rem', padding: '0.25rem 0.65rem' }}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              ref={inputRef}
              value={customLabel}
              onChange={e => setCustomLabel(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && addCustom()}
              placeholder="Write a custom target..."
              className="form-input"
              style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={addCustom} disabled={!customLabel.trim()}>Add</button>
          </div>
        </div>
      )}
      {allDone && goals.length > 0 && (
        <p style={{ fontSize: '0.82rem', color: 'var(--success)', marginTop: '0.85rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Check size={14} /> Every target for today has been completed.
        </p>
      )}
    </div>
  );
}

function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [syncError, setSyncError] = useState('');
  const [shadowMode, setShadowMode] = useState(false);

  const fetchDashboard = async () => {
    try { const r = await API.get('/dashboard'); setData(r.data); } catch { /* ignore */ } finally { setLoading(false); }
  };
  const fetchSyncStatus = async () => {
    try { const r = await API.get('/sync/status'); setSyncStatus(r.data); } catch { /* ignore */ }
  };
  const fetchSnapshots = async () => {
    try { const r = await API.get('/snapshots?days=30'); setSnapshots(r.data.snapshots || []); } catch { /* ignore */ }
  };

  useEffect(() => {
    fetchDashboard();
    fetchSyncStatus();
    fetchSnapshots();
  }, []);

  useEffect(() => {
    if (data?.syncing) {
      const interval = setInterval(async () => {
        const status = await API.get('/sync/status').then(r => r.data).catch(() => null);
        if (status?.synced) {
          clearInterval(interval);
          fetchDashboard();
          fetchSyncStatus();
          fetchSnapshots();
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [data?.syncing]);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      setSyncError('');
      await API.post('/sync/now');
      const initialSyncTime = syncStatus?.lastFullSync;
      const poll = setInterval(async () => {
        try {
          const r = await API.get('/sync/status');
          if (r.data.lastFullSync !== initialSyncTime) {
            clearInterval(poll);
            await fetchDashboard();
            setSyncStatus(r.data);
            await fetchSnapshots();
            setSyncing(false);
          }
        } catch { /* ignore */ }
      }, 3000);
      setTimeout(() => { clearInterval(poll); setSyncing(false); }, 30000);
    } catch (err) {
      setSyncError(err.response?.data?.message || 'Sync failed. Try again.');
      setSyncing(false);
    }
  };

  const formatSyncTime = (d) => d ? new Date(d).toLocaleString() : 'Never';

  const hasAny = user?.githubUsername || user?.codeforcesHandle || user?.leetcodeUsername
    || user?.wakatimeConfiguredAt || user?.stackoverflowId
    || user?.npmPackages?.length > 0 || user?.pypiPackages?.length > 0;

  const firstName = user?.name?.trim().split(/\s+/)[0];

  if (loading) return <DashboardSkeleton />;

  return (
    <div className={`page dashboard-page tracker-workspace ${shadowMode ? 'shadow-mode' : ''}`}>
      <WorkspaceScene user={user} snapshots={snapshots} data={data} name={firstName}>
        <div className="dashboard-header-actions">
          <div className="sync-time">
            Last synced: {formatSyncTime(syncStatus?.lastFullSync || data?.lastSyncedAt)}
          </div>
          {syncing ? (
            <LatticeLoader label="Syncing" status="working" pattern="orbit" grid={3} cellSize={4} gap={2} fontSize={12} />
          ) : (
            <SpecularButton type="button" size="sm" onClick={handleSyncNow}>
              Sync Now
            </SpecularButton>
          )}
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }} title="Toggle Shadow Board">
            <SquishSwitch
              checked={shadowMode}
              onChange={setShadowMode}
              label="Shadow"
              width={48}
              height={24}
              radius={12}
              trackColor="#1c1c22"
              trackOnColor="#f43f5e"
            />
          </div>
        </div>
      </WorkspaceScene>

      {syncError && (
        <div className="dashboard-notice" style={{ borderColor: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5' }}>
          {syncError}
        </div>
      )}
      {data?.syncing && (
        <div className="dashboard-notice">
          <LatticeLoader label="Initial synchronization is running" status="working" pattern="sweep" grid={4} cellSize={4} gap={2} fontSize={13} />
        </div>
      )}

      {!hasAny && (
        <section className="tracker-onboarding">
          <h2>Connect your first developer account</h2>
          <p>Select any platform in your profile settings to start collecting activity and daily snapshots.</p>
          <div className="tracker-onboarding-links">
            {[
              { label: 'GitHub', detail: 'Repositories and contribution history' },
              { label: 'Codeforces', detail: 'Contest ratings and submissions' },
              { label: 'LeetCode', detail: 'Problem counts and practice queue' },
              { label: 'WakaTime', detail: 'Weekly coding hours and languages' },
            ].map(({ label, detail }) => (
              <Link key={label} to="/profile">
                <strong>{label}</strong>
                <small>{detail}</small>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="tracker-daily-grid">
        <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} colors={['#f97316', '#3b82f6', '#27272a']}>
          <div style={{ height: '100%' }}>
            <StreakWidget />
          </div>
        </BorderGlow>
        <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} colors={['#22c55e', '#3b82f6', '#27272a']}>
          <div style={{ height: '100%' }}>
            <GoalsWidget />
          </div>
        </BorderGlow>
      </div>

      {shadowMode && data?.shadow && (
        <section aria-label="Anti-metrics" className="metric-strip" style={{ borderColor: 'rgba(244, 63, 94, 0.35)' }}>
          <div className="metric-cell shadow-card">
            <span className="stat-value"><Counter value={data.shadow.longestZeroStreak || 0} fontSize={28} fontWeight={600} color="#fda4af" /></span>
            <span className="stat-label">Longest Zero-Commit Streak (Days)</span>
          </div>
          <div className="metric-cell shadow-card">
            <span className="stat-value" style={{ fontSize: '1.15rem' }}>
              {data.shadow.oldestRepo?.name || 'None'}
            </span>
            <span className="stat-label">
              Most Dormant Repository {data.shadow.oldestRepo?.daysAgo ? `(${data.shadow.oldestRepo.daysAgo} days ago)` : ''}
            </span>
          </div>
          <div className="metric-cell shadow-card">
            <span className="stat-value"><Counter value={data.shadow.lcStruggle || 0} fontSize={28} fontWeight={600} color="#fda4af" /></span>
            <span className="stat-label">Recent Unsolved Attempts</span>
          </div>
        </section>
      )}

      <h2 className="section-title">Workspace modules</h2>
      <div className="directory-list">
        <Link to="/github" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><Github size={16} /> GitHub Activity</span>
            {user?.githubUsername
              ? <span className="badge badge-connected">Connected: {user.githubUsername}</span>
              : <span className="badge">Pending setup</span>}
          </div>
          <p>Monitor commits, pull requests, and yearly contribution streaks across your repositories.</p>
        </Link>

        <Link to="/cp" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><Code2 size={16} /> Competitive Programming</span>
            {user?.codeforcesHandle || user?.leetcodeUsername
              ? (
                <span className="badge badge-connected">
                  {[user?.codeforcesHandle && `CF: ${user.codeforcesHandle}`, user?.leetcodeUsername && `LC: ${user.leetcodeUsername}`].filter(Boolean).join(' / ')}
                </span>
              )
              : <span className="badge">Pending setup</span>}
          </div>
          <p>Track Codeforces ratings, LeetCode problem difficulty progress, and skill decay warnings.</p>
        </Link>

        <Link to="/repos" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><BarChart2 size={16} /> Repository Visualizer</span>
            {user?.githubUsername
              ? <span className="badge badge-connected">Connected</span>
              : <span className="badge">Pending setup</span>}
          </div>
          <p>Inspect language distributions, stargazer counts, file trees, and repository architecture analysis.</p>
        </Link>

        <Link to="/practice" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><FileEdit size={16} /> Practice Review</span>
            <span className="badge">Attempted queue</span>
          </div>
          <p>Review problems you attempted without an accepted verdict alongside direct editorial references.</p>
        </Link>

        <Link to="/contests" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><Trophy size={16} /> Contest Calendar</span>
            <span className="badge badge-connected">Codeforces and LeetCode</span>
          </div>
          <p>Browse upcoming competitive programming contests with start countdowns and registration links.</p>
        </Link>

        <Link to="/journal" className="directory-row">
          <div className="directory-row-head">
            <span className="directory-row-title"><BookOpen size={16} /> Developer Journal</span>
            <span className="badge">Session log</span>
          </div>
          <p>Document what you built, debugged, or studied each day with searchable tags.</p>
        </Link>
      </div>
    </div>
  );
}

export default Dashboard;
