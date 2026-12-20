import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  CalendarPlus,
  Check,
  ExternalLink,
  Pause,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Timer,
  Trophy,
} from 'lucide-react';
import API from '../api/axios';
import RubberSegment from './reactbits/RubberSegment';
import BorderGlow from './reactbits/BorderGlow';

const FOCUS_STORAGE_KEY = 'devact-focus-timer-v1';

function buildGoogleCalendarUrl(contest) {
  const start = new Date(contest.startTime);
  const end = new Date(start.getTime() + (contest.durationSeconds || 7200) * 1000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${contest.platform === 'leetcode' ? 'LeetCode' : 'Codeforces'}: ${contest.name}`,
    dates: `${fmt(start)}/${fmt(end)}`,
    details: `Contest link: ${contest.url || contest.registerUrl}`,
    location: contest.url || contest.registerUrl,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

function formatTimeLeft(ms) {
  const diff = Math.max(0, ms);
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

function formatTimerClock(totalSeconds) {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function loadTimerState() {
  try {
    const raw = window.localStorage.getItem(FOCUS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.durationMin === 'number') return parsed;
  } catch {
    /* ignore storage errors */
  }
  return null;
}

function saveTimerState(state) {
  try {
    window.localStorage.setItem(FOCUS_STORAGE_KEY, JSON.stringify(state));
  } catch {
    /* ignore storage errors */
  }
}

export function TodayActionCard({ data }) {
  const [nextContest, setNextContest] = useState(null);
  const [decayIndex, setDecayIndex] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    API.get('/contests')
      .then((res) => {
        if (!active) return;
        const upcoming = Array.isArray(res.data) ? res.data[0] : null;
        if (upcoming) setNextContest(upcoming);
      })
      .catch(() => null);
    const tick = setInterval(() => setNowMs(Date.now()), 60000);
    return () => {
      active = false;
      clearInterval(tick);
    };
  }, []);

  const nextProblem = data?.upsolve?.nextProblem || null;
  const decayAlerts = data?.decayAlerts || [];
  const activeDecay = decayAlerts.length > 0 ? decayAlerts[decayIndex % decayAlerts.length] : null;

  return (
    <BorderGlow
      borderRadius={10}
      glowIntensity={0.35}
      fillOpacity={0.08}
      backgroundColor="rgba(15, 16, 21, 0.84)"
      colors={['#3b82f6', '#f59e0b', '#27272a']}
    >
      <div className="dashboard-card action-deck-card">
        <div className="action-deck-head">
          <h3>
            <Sparkles size={16} style={{ color: '#60a5fa' }} />
            Today&apos;s Next Actions
          </h3>
          <span className="action-deck-sub">Prioritized from your queue, decay &amp; calendar</span>
        </div>

        <div className="action-deck-rows">
          <div className="action-row">
            <div className="action-row-main">
              <div className="action-row-kicker">
                <span>Upsolve target</span>
                {nextProblem?.isDue && <span className="action-pill action-pill--warn">Due now</span>}
                {!nextProblem?.isDue && data?.upsolve?.activeCount > 0 && (
                  <span className="action-pill">{data.upsolve.activeCount} in queue</span>
                )}
              </div>
              {nextProblem ? (
                <div className="action-row-title">
                  {nextProblem.title}
                  {nextProblem.rating ? ` (${nextProblem.rating})` : ''}
                </div>
              ) : (
                <div className="action-row-muted">
                  All synced attempts cleared — add a stretch problem in Upsolve Queue.
                </div>
              )}
            </div>
            <div className="action-row-btns">
              {nextProblem?.link && (
                <a
                  href={nextProblem.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Solve <ExternalLink size={12} />
                </a>
              )}
              <Link
                to={data?.upsolve?.dueCount > 0 ? '/practice?tab=due' : '/practice'}
                className="btn btn-ghost btn-sm"
              >
                AI Coach
              </Link>
            </div>
          </div>

          <div className="action-row">
            <div className="action-row-main">
              <div className="action-row-kicker">
                <span>
                  <Activity size={12} style={{ verticalAlign: '-2px', marginRight: '0.25rem' }} />
                  Skill decay
                </span>
                {decayAlerts.length > 1 && (
                  <button
                    type="button"
                    className="action-cycle-btn"
                    onClick={() => setDecayIndex((i) => i + 1)}
                  >
                    Next ({(decayIndex % decayAlerts.length) + 1}/{decayAlerts.length})
                  </button>
                )}
              </div>
              {activeDecay ? (
                <div className="action-row-title" style={{ textTransform: 'capitalize' }}>
                  {activeDecay.name}{' '}
                  <span style={{ color: '#fbbf24', fontWeight: 500, fontSize: '0.8rem' }}>
                    ({activeDecay.daysSince}d idle)
                  </span>
                </div>
              ) : (
                <div className="action-row-muted">
                  No skills idle beyond 10 days — solid consistency across languages and topics.
                </div>
              )}
            </div>
            <div className="action-row-btns">
              {activeDecay?.recommendation ? (
                <a
                  href={activeDecay.recommendation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                >
                  Practice <ExternalLink size={12} />
                </a>
              ) : (
                <Link to="/cp" className="btn btn-ghost btn-sm">
                  View skills
                </Link>
              )}
            </div>
          </div>

          <div className="action-row">
            <div className="action-row-main">
              <div className="action-row-kicker">
                <span>
                  <Trophy size={12} style={{ verticalAlign: '-2px', marginRight: '0.25rem' }} />
                  Next contest
                </span>
                {nextContest && (
                  <span className="action-pill">
                    Starts in {formatTimeLeft(new Date(nextContest.startTime).getTime() - nowMs)}
                  </span>
                )}
              </div>
              {nextContest ? (
                <div className="action-row-title">{nextContest.name}</div>
              ) : (
                <div className="action-row-muted">Fetching upcoming Codeforces &amp; LeetCode rounds...</div>
              )}
            </div>
            <div className="action-row-btns">
              {nextContest && (
                <>
                  <a
                    href={buildGoogleCalendarUrl(nextContest)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-ghost btn-sm"
                    title="Add to Google Calendar"
                  >
                    <CalendarPlus size={13} /> Cal
                  </a>
                  <a
                    href={nextContest.registerUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn btn-secondary btn-sm"
                  >
                    Register
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </BorderGlow>
  );
}

export function FocusLogCard({ data, onNotify }) {
  const defaultTask = useMemo(
    () => (data?.upsolve?.nextProblem?.title ? `Upsolve: ${data.upsolve.nextProblem.title}` : ''),
    [data?.upsolve?.nextProblem?.title]
  );

  const initial = loadTimerState();
  const [durationMin, setDurationMin] = useState(initial?.durationMin || 25);
  const [endAtMs, setEndAtMs] = useState(initial?.endAtMs || null);
  const [pausedSec, setPausedSec] = useState(
    typeof initial?.pausedSec === 'number' ? initial.pausedSec : (initial?.durationMin || 25) * 60
  );
  const [task, setTask] = useState(initial?.task ?? '');
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [noteInput, setNoteInput] = useState('');
  const [logging, setLogging] = useState(false);
  const [loggedLocally, setLoggedLocally] = useState(false);
  const journaledToday = loggedLocally || Boolean(data?.todayJournaled);

  const running = Boolean(endAtMs);
  const remainingSec = running ? Math.max(0, Math.ceil((endAtMs - nowMs) / 1000)) : pausedSec;

  useEffect(() => {
    saveTimerState({ durationMin, endAtMs, pausedSec, task });
  }, [durationMin, endAtMs, pausedSec, task]);

  const appendLogLine = async (line, tag = 'focus') => {
    if (!line.trim()) return;
    setLogging(true);
    try {
      await API.post('/journal/today/append', { line, tag });
      setLoggedLocally(true);
      onNotify?.({
        id: Date.now(),
        title: 'Logged to today’s journal',
        description: line,
        tone: 'success',
      });
    } catch {
      onNotify?.({
        id: Date.now(),
        title: 'Could not save log',
        description: 'Unable to append to today’s journal entry.',
        tone: 'error',
      });
    } finally {
      setLogging(false);
    }
  };

  useEffect(() => {
    if (!running) return undefined;
    const tick = setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (now >= endAtMs) {
        clearInterval(tick);
        setEndAtMs(null);
        setPausedSec(durationMin * 60);
        const summary = `[${durationMin}m Focus] ${task.trim() || defaultTask || 'Deep coding session completed'}`;
        setNoteInput(summary);
        onNotify?.({
          id: Date.now(),
          title: `${durationMin}m focus sprint complete`,
          description: 'Click Log to save this sprint to your engineering journal.',
          tone: 'success',
        });
      }
    }, 1000);
    return () => clearInterval(tick);
  }, [running, endAtMs, durationMin, task, defaultTask, onNotify]);

  const handlePresetChange = (mins) => {
    setEndAtMs(null);
    setDurationMin(mins);
    setPausedSec(mins * 60);
  };

  const toggleTimer = () => {
    if (running) {
      const left = Math.max(1, Math.ceil((endAtMs - Date.now()) / 1000));
      setPausedSec(left);
      setEndAtMs(null);
    } else {
      const baseSec = pausedSec > 0 ? pausedSec : durationMin * 60;
      setNowMs(Date.now());
      setEndAtMs(Date.now() + baseSec * 1000);
    }
  };

  const resetTimer = () => {
    setEndAtMs(null);
    setPausedSec(durationMin * 60);
  };

  const handleQuickLog = async (e) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const text = noteInput.trim();
    setNoteInput('');
    await appendLogLine(text, 'worklog');
  };

  return (
    <BorderGlow
      borderRadius={10}
      glowIntensity={0.35}
      fillOpacity={0.08}
      backgroundColor="rgba(15, 16, 21, 0.84)"
      colors={['#22c55e', '#3b82f6', '#27272a']}
    >
      <div className="dashboard-card action-deck-card">
        <div className="action-deck-head">
          <h3>
            <Timer size={16} style={{ color: '#4ade80' }} />
            Focus Sprint &amp; Quick Log
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            {journaledToday && (
              <span className="badge badge-connected">
                <Check size={11} /> Logged today
              </span>
            )}
            <Link to="/journal" className="btn btn-ghost btn-sm">
              Journal
            </Link>
          </div>
        </div>

        <div className="focus-timer-bar">
          <div className="focus-clock">{formatTimerClock(remainingSec)}</div>
          <div className="focus-controls">
            <RubberSegment
              ariaLabel="Focus duration"
              value={durationMin}
              onChange={handlePresetChange}
              size="sm"
              items={[15, 25, 45].map((m) => ({ value: m, label: `${m}m` }))}
            />
            <button type="button" className="btn btn-primary btn-sm" onClick={toggleTimer}>
              {running ? <Pause size={13} /> : <Play size={13} />}
              {running ? 'Pause' : 'Start'}
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={resetTimer}
              aria-label="Reset timer"
            >
              <RotateCcw size={13} />
            </button>
          </div>
        </div>

        <input
          className="form-input focus-task-input"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder={defaultTask || 'Sprint target (e.g. Solve D. Tree Jumps, refactor auth tests)...'}
        />

        <form className="quick-log-form" onSubmit={handleQuickLog}>
          <input
            className="form-input"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="Quick log: what did you ship, debug, or learn?"
          />
          <button
            type="submit"
            className="btn btn-secondary btn-sm"
            disabled={!noteInput.trim() || logging}
          >
            <Send size={13} /> {logging ? 'Saving' : 'Log'}
          </button>
        </form>
      </div>
    </BorderGlow>
  );
}
