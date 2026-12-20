import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import {
  Github,
  Code2,
  BarChart2,
  Flame,
  Plus,
  Minus,
  Trash2,
  Check,
  Trophy,
  FileEdit,
  BookOpen,
  Clock,
  AlertTriangle,
  RotateCw,
} from 'lucide-react';
import CubeRoomBackground from '../components/CubeRoomBackground';
import WorkspaceScene from '../components/WorkspaceScene';
import { TodayActionCard, FocusLogCard } from '../components/DashboardActionDeck';
import useCubeScrollPlanes from '../hooks/useCubeScrollPlanes';
import Counter from '../components/reactbits/Counter';
import SpringCheck from '../components/reactbits/SpringCheck';
import SquishSwitch from '../components/reactbits/SquishSwitch';
import SpecularButton from '../components/reactbits/SpecularButton';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import BorderGlow from '../components/reactbits/BorderGlow';
import SwipeRow from '../components/reactbits/SwipeRow';
import SwipeToast from '../components/reactbits/SwipeToast';
import SplitFlapText from '../components/reactbits/SplitFlapText';
import RubberSegment from '../components/reactbits/RubberSegment';
import ElasticSlider from '../components/reactbits/ElasticSlider';
import ContextMeter from '../components/reactbits/ContextMeter';
import FlipCard from '../components/reactbits/FlipCard';
import './TrackerWorkspace.css';
import { DashboardSkeleton } from '../components/SkeletonLoaders';

function formatCountdown(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return mins > 0 ? `${mins}m ${String(rem).padStart(2, '0')}s` : `${rem}s`;
}

function StreakWidget() {
  const [streak, setStreak] = useState(null);
  const [hoveredDay, setHoveredDay] = useState(null);
  const [windowDays, setWindowDays] = useState(52);

  useEffect(() => {
    API.get('/streak').then((r) => setStreak(r.data)).catch(() => null);
  }, []);

  if (!streak) return null;

  const visibleDays = (streak.last52 || []).slice(-windowDays);
  const activeDay = hoveredDay || visibleDays[visibleDays.length - 1];

  return (
    <div className="dashboard-card" style={{ border: 'none', background: 'transparent', height: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', gap: '0.75rem', flexWrap: 'wrap' }}>
        <div>
          <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: 0, fontSize: '1rem', fontWeight: 600 }}>
            <Flame size={17} style={{ color: streak.currentStreak > 0 ? '#f97316' : 'var(--text-muted)' }} />
            Coding Streak
          </h3>
          <div style={{ marginTop: '0.45rem' }}>
            <SplitFlapText
              words={[streak.activeToday ? 'STREAK ACTIVE' : 'LOG ACTIVITY']}
              fontSize={11}
              padTo={13}
              gap={3}
              flipsPerChar={4}
              loop={false}
              tileColor="#141418"
              textColor={streak.activeToday ? '#4ade80' : '#a1a1aa'}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: '1.25rem', textAlign: 'right' }}>
          {[
            ['Current', streak.currentStreak, streak.currentStreak > 0 ? '#f97316' : '#a1a1aa'],
            ['Best', streak.longestStreak, '#a1a1aa'],
            ['Total', streak.totalActiveDays, '#a1a1aa'],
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

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.65rem', gap: '0.5rem', flexWrap: 'wrap' }}>
        <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>Hover or tap any day to inspect</span>
        <RubberSegment
          ariaLabel="Streak window"
          value={windowDays}
          onChange={setWindowDays}
          size="sm"
          items={[14, 30, 52].map((d) => ({ value: d, label: `${d}d` }))}
        />
      </div>

      <div
        className="streak-heatmap-interactive"
        role="group"
        aria-label="Coding activity strip. Hover or focus a square to inspect the date."
      >
        {visibleDays.map((entry) => {
          const isSelected = activeDay?.date === entry.date;
          return (
            <button
              type="button"
              key={entry.date}
              title={`${entry.date}: ${entry.active ? 'Active' : 'No activity'}`}
              aria-label={`${entry.date}: ${entry.active ? 'Active' : 'No activity'}`}
              aria-pressed={isSelected}
              onMouseEnter={() => setHoveredDay(entry)}
              onFocus={() => setHoveredDay(entry)}
              onClick={() => setHoveredDay(entry)}
              style={{
                width: windowDays <= 14 ? '18px' : windowDays <= 30 ? '15px' : '12px',
                height: windowDays <= 14 ? '18px' : windowDays <= 30 ? '15px' : '12px',
                padding: 0,
                borderRadius: '3px',
                border: isSelected ? '1px solid #fafafa' : '1px solid transparent',
                background: entry.active ? '#f97316' : 'rgba(255,255,255,0.07)',
                cursor: 'pointer',
                flexShrink: 0,
                transition: 'transform 0.12s ease, border-color 0.12s ease',
                transform: isSelected ? 'scale(1.18)' : 'scale(1)',
              }}
            />
          );
        })}
      </div>

      {activeDay && (
        <p style={{ fontSize: '0.76rem', color: 'var(--text-secondary)', marginTop: '0.7rem', fontFamily: 'var(--font-mono)' }}>
          {activeDay.date}: <strong style={{ color: activeDay.active ? '#fb923c' : 'var(--text-muted)' }}>{activeDay.active ? 'Active day recorded' : 'No activity recorded'}</strong>
        </p>
      )}
    </div>
  );
}

const SLIDER_GOALS = [
  { key: 'lc_solved', label: 'LeetCode', makeLabel: (n) => `Solve ${n} LC ${n === 1 ? 'problem' : 'problems'}` },
  { key: 'github_commits', label: 'GitHub', makeLabel: (n) => `Make ${n} GitHub ${n === 1 ? 'commit' : 'commits'}` },
  { key: 'waka_hours', label: 'Hours', makeLabel: (n) => `Code for ${n}h (Waka)` },
  { key: 'cf_submitted', label: 'CF', makeLabel: (n) => `Submit ${n} on CF` },
];

function GoalsWidget() {
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [goalType, setGoalType] = useState('lc_solved');
  const [targetCount, setTargetCount] = useState(2);
  const [customLabel, setCustomLabel] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    API.get('/goals').then((r) => setGoals(r.data.goals || [])).catch(() => null).finally(() => setLoading(false));
  }, []);

  const persist = async (list) => {
    const payload = list.map(({ id, label, type, target }) => ({ id, label, type, target, enabled: true }));
    await API.put('/goals', { goals: payload }).catch(() => null);
  };

  const selectedGoalConfig = SLIDER_GOALS.find((item) => item.key === goalType) || SLIDER_GOALS[0];

  const addTunedGoal = async () => {
    const label = selectedGoalConfig.makeLabel(targetCount);
    const g = {
      id: crypto.randomUUID(),
      label,
      type: selectedGoalConfig.key,
      target: targetCount,
      current: 0,
      done: false,
    };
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
    const u = goals.filter((g) => g.id !== id);
    setGoals(u);
    await persist(u);
  };

  const toggleDone = async (id) => {
    setGoals(goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)));
    try {
      await API.patch(`/goals/${id}/toggle`);
    } catch {
      setGoals(goals.map((g) => (g.id === id ? { ...g, done: !g.done } : g)));
    }
  };

  const doneCount = goals.filter((g) => g.done || (g.type !== 'custom' && (g.current || 0) >= g.target)).length;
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
              <Counter value={doneCount} fontSize={12} fontWeight={600} color={allDone ? '#4ade80' : '#a1a1aa'} />/{goals.length}
            </span>
          )}
        </h3>
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => {
            setAdding(!adding);
            if (!adding) setTimeout(() => inputRef.current?.focus(), 60);
          }}
        >
          <Plus size={13} /> {adding ? 'Close' : 'Add Goal'}
        </button>
      </div>

      {goals.length === 0 && !adding && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', padding: '0.5rem 0' }}>
          No goals configured yet. Open Add Goal to dial in a daily target or write your own.
        </p>
      )}

      {goals.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: adding ? '1rem' : 0 }}>
          {goals.map((g) => {
            const pct = g.type === 'custom' ? (g.done ? 100 : 0) : Math.min(100, Math.round(((g.current || 0) / g.target) * 100));
            const isDone = g.done || pct >= 100;
            return (
              <SwipeRow
                key={g.id}
                label={g.label}
                height={g.type === 'custom' ? 46 : 58}
                radius={8}
                actionWidth={68}
                rowColor="rgba(12, 13, 17, 0.85)"
                actionColor="#ef4444"
                drawerColor="rgba(24, 24, 27, 0.88)"
                onAction={() => removeGoal(g.id)}
                onCommit={() => removeGoal(g.id)}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    width: '100%',
                    padding: '0 0.75rem',
                    borderRadius: '8px',
                    border: `1px solid ${isDone ? 'rgba(34, 197, 94, 0.32)' : 'rgba(255, 255, 255, 0.07)'}`,
                    height: '100%',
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
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.3rem', paddingLeft: '28px' }}>
                        <div style={{ flex: 1, height: '3px', background: 'var(--border)', borderRadius: '2px' }}>
                          <div style={{ width: `${pct}%`, height: '100%', background: isDone ? 'var(--success)' : 'var(--accent)', borderRadius: '2px' }} />
                        </div>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', flexShrink: 0, fontFamily: 'var(--font-mono)' }}>{g.current || 0}/{g.target}</span>
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeGoal(g.id)}
                    aria-label="Remove goal"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: '0.2rem', flexShrink: 0 }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </SwipeRow>
            );
          })}
          <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            Drag any goal row left to delete it.
          </span>
        </div>
      )}

      {adding && (
        <div style={{ background: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--r-sm)', padding: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.5rem', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Drag slider to set target</span>
            <RubberSegment
              ariaLabel="Target platform"
              value={goalType}
              onChange={setGoalType}
              size="sm"
              items={SLIDER_GOALS.map((item) => ({ value: item.key, label: item.label }))}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.85rem', flexWrap: 'wrap' }}>
            <ElasticSlider
              value={targetCount}
              onChange={setTargetCount}
              startingValue={1}
              maxValue={12}
              isStepped
              stepSize={1}
              ticks
              thumb
              valuePosition="bubble"
              formatValue={(v) => `${v}`}
              rangeColor="#3b82f6"
              trackColor="rgba(255,255,255,0.12)"
              iconColor="#a1a1aa"
              leftIcon={<Minus size={14} />}
              rightIcon={<Plus size={14} />}
              maxStretch={28}
              style={{ flex: 1, minWidth: '180px', width: 'auto' }}
              ariaLabel="Daily target amount"
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={addTunedGoal}>
              {selectedGoalConfig.makeLabel(targetCount)}
            </button>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
            <input
              ref={inputRef}
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && addCustom()}
              placeholder="Or write a custom target..."
              className="form-input"
              style={{ padding: '0.45rem 0.75rem', fontSize: '0.84rem' }}
            />
            <button type="button" className="btn btn-secondary btn-sm" onClick={addCustom} disabled={!customLabel.trim()}>Add</button>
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
  const contentRef = useRef(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncStatus, setSyncStatus] = useState(null);
  const [snapshots, setSnapshots] = useState([]);
  const [shadowMode, setShadowMode] = useState(false);
  const [cooldownUntilMs, setCooldownUntilMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [toast, setToast] = useState(null);

  useCubeScrollPlanes(contentRef, !loading, shadowMode);

  const applyCooldownFromResponse = useCallback((payload) => {
    if (payload?.resetAt) {
      setCooldownUntilMs(new Date(payload.resetAt).getTime());
    } else if (typeof payload?.retryAfterSeconds === 'number' && payload.retryAfterSeconds > 0) {
      setCooldownUntilMs(Date.now() + payload.retryAfterSeconds * 1000);
    } else if (typeof payload?.cooldownRemainingSeconds === 'number') {
      setCooldownUntilMs(
        payload.cooldownRemainingSeconds > 0 ? Date.now() + payload.cooldownRemainingSeconds * 1000 : 0
      );
    }
  }, []);

  const fetchDashboard = useCallback(async () => {
    try {
      const r = await API.get('/dashboard');
      setData(r.data);
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSyncStatus = useCallback(async () => {
    try {
      const r = await API.get('/sync/status');
      setSyncStatus(r.data);
      applyCooldownFromResponse(r.data);
    } catch {
      /* ignore */
    }
  }, [applyCooldownFromResponse]);

  const fetchSnapshots = useCallback(async () => {
    try {
      const r = await API.get('/snapshots?days=30');
      setSnapshots(r.data.snapshots || []);
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
    fetchSyncStatus();
    fetchSnapshots();
  }, [fetchDashboard, fetchSyncStatus, fetchSnapshots]);

  const remainingSeconds = Math.max(0, Math.ceil((cooldownUntilMs - nowMs) / 1000));

  useEffect(() => {
    if (cooldownUntilMs <= Date.now()) return undefined;
    const tick = setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= cooldownUntilMs) {
        clearInterval(tick);
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [cooldownUntilMs]);

  useEffect(() => {
    if (data?.syncing) {
      const interval = setInterval(async () => {
        const status = await API.get('/sync/status').then((r) => r.data).catch(() => null);
        if (status?.synced) {
          clearInterval(interval);
          fetchDashboard();
          fetchSyncStatus();
          fetchSnapshots();
        }
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [data?.syncing, fetchDashboard, fetchSyncStatus, fetchSnapshots]);

  const showRateLimitToast = (secs, resetIso) => {
    const resetLabel = resetIso
      ? new Date(resetIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      : null;
    setToast({
      id: Date.now(),
      title: 'Sync cooldown active',
      description: `Rate limit resets in ${formatCountdown(secs)}${resetLabel ? ` (at ${resetLabel})` : ''}.`,
      tone: 'warning',
    });
  };

  const handleSyncNow = async () => {
    if (remainingSeconds > 0) {
      showRateLimitToast(remainingSeconds, cooldownUntilMs ? new Date(cooldownUntilMs).toISOString() : null);
      return;
    }

    setSyncing(true);
    try {
      const res = await API.post('/sync/now');
      applyCooldownFromResponse(res.data);
      setNowMs(Date.now());
      await Promise.all([fetchDashboard(), fetchSyncStatus(), fetchSnapshots()]);
      setSyncing(false);
      setToast({
        id: Date.now(),
        title: 'Synchronization complete',
        description: 'All connected platforms and daily snapshots are up to date.',
        tone: 'success',
      });
    } catch (err) {
      const payload = err.response?.data;
      if (err.response?.status === 429) {
        applyCooldownFromResponse(payload);
        setNowMs(Date.now());
        const secs = payload?.retryAfterSeconds || 300;
        showRateLimitToast(secs, payload?.resetAt);
      } else {
        setToast({
          id: Date.now(),
          title: 'Sync failed',
          description: payload?.message || 'Unable to sync platforms right now. Please try again.',
          tone: 'error',
        });
      }
      setSyncing(false);
    }
  };

  const formatSyncTime = (d) => (d ? new Date(d).toLocaleString() : 'Never');

  const hasAny =
    user?.githubUsername ||
    user?.codeforcesHandle ||
    user?.leetcodeUsername ||
    user?.wakatimeConfiguredAt ||
    user?.stackoverflowId ||
    user?.npmPackages?.length > 0 ||
    user?.pypiPackages?.length > 0;

  const firstName = user?.name?.trim().split(/\s+/)[0];

  const footprintData = useMemo(() => {
    const synced = [
      {
        label: 'GitHub Repos & Stars',
        tokens: (data?.github?.repos || 0) + (data?.github?.totalStars || 0),
        color: '#3b82f6',
      },
      {
        label: 'LeetCode Solves',
        tokens: data?.leetcode?.totalSolved || 0,
        color: '#22c55e',
      },
      {
        label: 'Codeforces Rating',
        tokens: data?.codeforces?.rating || 0,
        color: '#f59e0b',
      },
      {
        label: 'Coding Hours (7d)',
        tokens: Math.round((data?.wakatime?.totalSeconds || 0) / 3600),
        color: '#a855f7',
      },
    ].filter((entry) => entry.tokens > 0);

    if (synced.length > 0) {
      const sum = synced.reduce((acc, item) => acc + item.tokens, 0);
      return {
        items: synced,
        limit: Math.max(100, Math.ceil(sum * 1.15)),
        unit: 'pts',
        title: 'Engineering footprint',
      };
    }

    const setup = [
      { label: 'GitHub Linked', tokens: user?.githubUsername ? 25 : 0, color: '#3b82f6' },
      { label: 'LeetCode Linked', tokens: user?.leetcodeUsername ? 25 : 0, color: '#22c55e' },
      { label: 'Codeforces Linked', tokens: user?.codeforcesHandle ? 25 : 0, color: '#f59e0b' },
      { label: 'WakaTime Linked', tokens: user?.wakatimeConfiguredAt ? 25 : 0, color: '#a855f7' },
    ];
    return {
      items: setup,
      limit: 100,
      unit: '%',
      title: 'Workspace setup',
    };
  }, [data, user]);

  const modules = [
    {
      to: '/github',
      shortLabel: 'GitHub Tracker',
      icon: <Github size={16} />,
      title: 'GitHub Activity',
      badge: user?.githubUsername ? `Connected: ${user.githubUsername}` : 'Pending setup',
      connected: Boolean(user?.githubUsername),
      description: 'Monitor commits, pull requests, and yearly contribution streaks across repositories.',
      telemetry: data?.github
        ? [
            ['Public repos', String(data.github.repos ?? 0)],
            ['Stars earned', String(data.github.totalStars ?? 0)],
            ['Top stack', data.github.topLanguages?.slice(0, 2).join(', ') || 'None yet'],
          ]
        : [
            ['Account', user?.githubUsername || 'Not connected'],
            ['Tracking', 'Commits, PRs, yearly grid'],
          ],
    },
    {
      to: '/cp',
      shortLabel: 'CP Tracker',
      icon: <Code2 size={16} />,
      title: 'Competitive Programming',
      badge:
        user?.codeforcesHandle || user?.leetcodeUsername
          ? [user?.codeforcesHandle && `CF: ${user.codeforcesHandle}`, user?.leetcodeUsername && `LC: ${user.leetcodeUsername}`]
              .filter(Boolean)
              .join(' / ')
          : 'Pending setup',
      connected: Boolean(user?.codeforcesHandle || user?.leetcodeUsername),
      description: 'Track Codeforces ratings, LeetCode difficulty mix, and skill decay alerts.',
      telemetry: [
        ['Codeforces', data?.codeforces?.rating ? `${data.codeforces.rating} (${data.codeforces.rank || 'Rated'})` : user?.codeforcesHandle || 'Not linked'],
        ['LeetCode solved', data?.leetcode ? `${data.leetcode.totalSolved} total` : user?.leetcodeUsername || 'Not linked'],
        ['Hard / Medium', data?.leetcode ? `${data.leetcode.hard}H / ${data.leetcode.medium}M` : 'Sync to populate'],
      ],
    },
    {
      to: '/repos',
      shortLabel: 'Repo Visualizer',
      icon: <BarChart2 size={16} />,
      title: 'Repository Visualizer',
      badge: user?.githubUsername ? 'Interactive tree' : 'Pending setup',
      connected: Boolean(user?.githubUsername),
      description: 'Inspect language distributions, stargazer counts, file trees, and architecture.',
      telemetry: [
        ['Repositories', data?.github ? `${data.github.repos} indexed` : 'Link GitHub first'],
        ['Languages', data?.github?.topLanguages?.slice(0, 3).join(', ') || 'Waiting for sync'],
        ['Oldest repo', data?.shadow?.oldestRepo ? `${data.shadow.oldestRepo.name} (${data.shadow.oldestRepo.daysAgo}d)` : 'Active'],
      ],
    },
    {
      to: data?.upsolve?.dueCount ? '/practice?tab=due' : '/practice',
      shortLabel: 'Upsolve Queue',
      icon: <FileEdit size={16} />,
      title: 'Smart Upsolve Queue',
      badge: data?.upsolve?.dueCount
        ? `${data.upsolve.dueCount} due`
        : data?.upsolve?.activeCount
        ? `${data.upsolve.activeCount} active`
        : 'Upsolve coach',
      connected: Boolean(data?.upsolve?.activeCount || data?.upsolve?.upsolvedCount),
      description: 'Progressive 3-level AI hints, WA/TLE post-mortems, and spaced repetition on failed attempts.',
      telemetry: [
        ['Due / Active', `${data?.upsolve?.dueCount ?? 0} due / ${data?.upsolve?.activeCount ?? 0} active`],
        ['Upsolved', String(data?.upsolve?.upsolvedCount ?? 0)],
        ['Top mistake', data?.upsolve?.topMistakes?.[0]?.label || 'None logged'],
      ],
    },
    {
      to: '/contests',
      shortLabel: 'Contest Calendar',
      icon: <Trophy size={16} />,
      title: 'Contest Calendar',
      badge: 'Live schedule',
      connected: true,
      description: 'Browse upcoming Codeforces and LeetCode rounds with start timers and registration.',
      telemetry: [
        ['Platforms', 'Codeforces & LeetCode'],
        ['Features', 'Countdowns & quick links'],
        ['Last sync', formatSyncTime(syncStatus?.lastFullSync || data?.lastSyncedAt)],
      ],
    },
    {
      to: '/journal',
      shortLabel: 'Developer Journal',
      icon: <BookOpen size={16} />,
      title: 'Developer Journal',
      badge: 'Markdown notes',
      connected: false,
      description: 'Document what you built, debugged, or studied each day with searchable tags.',
      telemetry: [
        ['Format', 'Markdown & code blocks'],
        ['Search', 'Filter by tag & keyword'],
        ['Purpose', 'Keep engineering context'],
      ],
    },
  ];

  return (
    <div className={`cube-room-stage ${shadowMode ? 'shadow-mode' : ''}`}>
      <CubeRoomBackground accentMode={shadowMode ? 'shadow' : 'default'} />

      {toast && (
        <div className="da-toast-layer">
          <SwipeToast
            key={toast.id}
            open
            onClose={() => setToast(null)}
            title={toast.title}
            description={
              toast.tone === 'warning' && remainingSeconds > 0
                ? `Rate limit resets in ${formatCountdown(remainingSeconds)}.`
                : toast.description
            }
            icon={
              toast.tone === 'warning' ? (
                <Clock size={16} style={{ color: '#f59e0b' }} />
              ) : toast.tone === 'error' ? (
                <AlertTriangle size={16} style={{ color: '#ef4444' }} />
              ) : (
                <Check size={16} style={{ color: '#22c55e' }} />
              )
            }
            fuseColor={toast.tone === 'warning' ? '#f59e0b' : toast.tone === 'error' ? '#ef4444' : '#22c55e'}
            duration={6500}
            closeButton
          />
        </div>
      )}

      {loading ? (
        <div className="cube-room-content">
          <DashboardSkeleton />
        </div>
      ) : (
        <div ref={contentRef} className={`page dashboard-page tracker-workspace cube-room-content ${shadowMode ? 'shadow-mode' : ''}`}>

      <WorkspaceScene user={user} snapshots={snapshots} data={data} name={firstName}>
        <div className="dashboard-header-actions">
          <div className="sync-time">
            Last synced: {formatSyncTime(syncStatus?.lastFullSync || data?.lastSyncedAt)}
          </div>
          {syncing ? (
            <LatticeLoader label="Syncing" status="working" pattern="orbit" grid={3} cellSize={4} gap={2} fontSize={12} />
          ) : (
            <SpecularButton
              type="button"
              size="sm"
              onClick={handleSyncNow}
              lineColor={remainingSeconds > 0 ? '#f59e0b' : '#60a5fa'}
            >
              {remainingSeconds > 0 ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                  <Clock size={13} style={{ color: '#f59e0b' }} />
                  <span>Reset in {formatCountdown(remainingSeconds)}</span>
                </span>
              ) : (
                'Sync Now'
              )}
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

      {data?.syncing && (
        <div className="dashboard-notice">
          <LatticeLoader label="Initial synchronization is running" status="working" pattern="sweep" grid={4} cellSize={4} gap={2} fontSize={13} />
        </div>
      )}

      <div className="tracker-daily-grid" style={{ marginBottom: '1.35rem' }}>
        <div data-cube-slot>
          <div data-cube-plane style={{ height: '100%' }}>
            <TodayActionCard data={data} />
          </div>
        </div>
        <div data-cube-slot>
          <div data-cube-plane style={{ height: '100%' }}>
            <FocusLogCard data={data} onNotify={setToast} />
          </div>
        </div>
      </div>

      {!hasAny && (
        <div data-cube-slot style={{ margin: '1.5rem 0' }}>
          <div data-cube-plane>
            <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} backgroundColor="rgba(15, 16, 21, 0.84)">
              <section className="tracker-onboarding" style={{ margin: 0, border: 'none', background: 'transparent' }}>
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
            </BorderGlow>
          </div>
        </div>
      )}

      <div className="footprint-band" data-cube-slot>
        <div data-cube-plane>
          <ContextMeter
            title={footprintData.title}
            items={footprintData.items}
            limit={footprintData.limit}
            unit={footprintData.unit}
            defaultOpen
            showRemaining={false}
            width="100%"
            radius={10}
            surfaceColor="rgba(15, 16, 21, 0.84)"
            color="#fafafa"
          />
        </div>
      </div>

      <div className="tracker-daily-grid">
        <div data-cube-slot>
          <div data-cube-plane style={{ height: '100%' }}>
            <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} backgroundColor="rgba(15, 16, 21, 0.84)" colors={['#f97316', '#3b82f6', '#27272a']}>
              <div style={{ height: '100%' }}>
                <StreakWidget />
              </div>
            </BorderGlow>
          </div>
        </div>
        <div data-cube-slot>
          <div data-cube-plane style={{ height: '100%' }}>
            <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} backgroundColor="rgba(15, 16, 21, 0.84)" colors={['#22c55e', '#3b82f6', '#27272a']}>
              <div style={{ height: '100%' }}>
                <GoalsWidget />
              </div>
            </BorderGlow>
          </div>
        </div>
      </div>

      {shadowMode && data?.shadow && (
        <div data-cube-slot>
          <section data-cube-plane aria-label="Anti-metrics" className="metric-strip" style={{ borderColor: 'rgba(244, 63, 94, 0.35)' }}>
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
        </div>
      )}

      <div className="modules-section-head" data-cube-slot>
        <div data-cube-plane style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap', width: '100%' }}>
          <h2 className="section-title" style={{ marginBottom: 0 }}>Workspace modules</h2>
          <span className="modules-section-hint">Click or flick any card to inspect live stats</span>
        </div>
      </div>

      <div className="flip-module-grid">
        {modules.map((mod) => (
          <div key={mod.to} data-cube-slot>
            <div data-cube-plane>
              <FlipCard
                width="100%"
                height={212}
                radius={10}
                background="rgba(15, 16, 21, 0.86)"
                color="#fafafa"
                shadow={false}
                tiltMax={8}
                glareOpacity={0.14}
                hoverScale={1.015}
                ariaLabel={`${mod.title} interactive card`}
            front={
              <div className="flip-module-face">
                <div>
                  <div className="directory-row-head">
                    <span className="directory-row-title">{mod.icon} {mod.title}</span>
                    <span className={`badge ${mod.connected ? 'badge-connected' : ''}`}>{mod.badge}</span>
                  </div>
                  <p className="flip-module-desc">{mod.description}</p>
                </div>
                <div className="flip-module-footer">
                  <span className="flip-module-hint">
                    <RotateCw size={12} aria-hidden="true" /> Flip for telemetry
                  </span>
                  <Link
                    to={mod.to}
                    className="btn btn-ghost btn-sm"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Open
                  </Link>
                </div>
              </div>
            }
            back={
              <div className="flip-module-face flip-module-face--back">
                <div>
                  <div className="directory-row-head">
                    <span className="directory-row-title">{mod.icon} {mod.title}</span>
                    <span className="flip-module-hint">
                      <RotateCw size={12} aria-hidden="true" /> Back
                    </span>
                  </div>
                  <dl className="flip-telemetry-list">
                    {mod.telemetry.map(([label, value]) => (
                      <div key={label} className="flip-telemetry-row">
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
                <div className="flip-module-footer">
                  <span className="flip-module-hint">Click card to return</span>
                  <Link
                    to={mod.to}
                    className="btn btn-primary btn-sm"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => e.stopPropagation()}
                  >
                    Open {mod.shortLabel}
                  </Link>
                </div>
              </div>
            }
              />
            </div>
          </div>
        ))}
      </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
