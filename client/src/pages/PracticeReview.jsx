import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useSearchParams } from 'react-router-dom';
import API from '../api/axios';
import ReactMarkdown from 'react-markdown';
import {
  AlertTriangle,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  ExternalLink,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { PracticeReviewSkeleton } from '../components/SkeletonLoaders';
import SplitText from '../components/reactbits/SplitText';
import Counter from '../components/reactbits/Counter';
import RubberSegment from '../components/reactbits/RubberSegment';
import SpecularButton from '../components/reactbits/SpecularButton';
import LatticeLoader from '../components/reactbits/LatticeLoader';
import './PracticeReview.css';

const MISTAKE_TAGS = [
  'Edge Case',
  'TLE / Complexity',
  'Wrong Approach',
  'Off-by-One',
  'Implementation Bug',
  'Overflow / Types',
];

const REVIEW_INTERVALS = [
  { days: 1, label: '1d' },
  { days: 3, label: '3d' },
  { days: 7, label: '7d' },
  { days: 14, label: '14d' },
];

function formatReviewCountdown(iso) {
  if (!iso) return null;
  const diffMs = new Date(iso).getTime() - Date.now();
  if (diffMs <= 0) return 'Due now';
  const days = Math.ceil(diffMs / 86400000);
  return `Review in ${days}d`;
}

function UpsolveCard({ item, expanded, onToggleExpand, onSaved, onRemoved }) {
  const [notes, setNotes] = useState(item.notes || '');
  const [mistakes, setMistakes] = useState(item.mistakes || []);
  const [hints, setHints] = useState(item.hints || { level1: '', level2: '', level3: '' });
  const [activeHintLevel, setActiveHintLevel] = useState(() => {
    if (item.hints?.level3) return 3;
    if (item.hints?.level2) return 2;
    if (item.hints?.level1) return 1;
    return 0;
  });
  const [hintLoading, setHintLoading] = useState(0);
  const [hintError, setHintError] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedFlag, setSavedFlag] = useState(false);

  useEffect(() => {
    setNotes(item.notes || '');
    setMistakes(item.mistakes || []);
    setHints(item.hints || { level1: '', level2: '', level3: '' });
  }, [item.problemKey, item.notes, item.mistakes, item.hints]);

  const persistUpdate = async (patch) => {
    setSaving(true);
    try {
      const res = await API.put('/cp/upsolve', {
        problemKey: item.problemKey,
        platform: item.platform,
        title: item.title,
        link: item.link,
        editorialLink: item.editorialLink,
        rating: item.rating,
        verdict: item.verdict,
        tags: item.tags,
        notes,
        mistakes,
        ...patch,
      });
      onSaved(res.data.item);
      setSavedFlag(true);
      setTimeout(() => setSavedFlag(false), 1600);
    } catch {
      /* ignore transient save errors */
    } finally {
      setSaving(false);
    }
  };

  const toggleMistake = async (tag) => {
    const next = mistakes.includes(tag)
      ? mistakes.filter((t) => t !== tag)
      : [...mistakes, tag];
    setMistakes(next);
    await persistUpdate({ mistakes: next });
  };

  const requestHint = async (level) => {
    setHintError('');
    setActiveHintLevel(level);
    const key = `level${level}`;
    if (hints[key]) return;

    setHintLoading(level);
    try {
      const res = await API.post('/cp/upsolve/hint', {
        problemKey: item.problemKey,
        platform: item.platform,
        title: item.title,
        link: item.link,
        rating: item.rating,
        verdict: item.verdict,
        tags: item.tags,
        level,
        notes,
      });
      const updatedHints = { ...hints, [key]: res.data.hint };
      setHints(updatedHints);
      onSaved({ ...item, hints: updatedHints });
    } catch (err) {
      setHintError(err.response?.data?.message || 'Unable to generate hint right now.');
    } finally {
      setHintLoading(0);
    }
  };

  const dismiss = async () => {
    try {
      await API.delete(`/cp/upsolve/${encodeURIComponent(item.problemKey)}`);
      onRemoved(item.problemKey);
    } catch {
      /* ignore */
    }
  };

  const reviewLabel = formatReviewCountdown(item.nextReviewAt);
  const activeHintText = activeHintLevel ? hints[`level${activeHintLevel}`] : '';

  return (
    <article
      className={`upsolve-card ${item.isDue ? 'is-due' : ''} ${item.status === 'upsolved' ? 'is-upsolved' : ''}`}
    >
      <div className="upsolve-card-head">
        <div style={{ flex: 1, minWidth: '220px' }}>
          <div className="upsolve-card-title">{item.title}</div>
          <div className="upsolve-meta-row">
            <span className="upsolve-pill" style={{ textTransform: 'capitalize' }}>
              {item.platform}
            </span>
            {item.rating && <span className="upsolve-pill">Rating {item.rating}</span>}
            {item.verdict && (
              <span className={`verdict ${item.status === 'upsolved' ? 'accepted' : 'rejected'}`}>
                {item.verdict}
              </span>
            )}
            {item.isDue && (
              <span className="upsolve-pill upsolve-pill--due">
                <Clock size={11} /> Due for review
              </span>
            )}
            {!item.isDue && item.status === 'reviewing' && reviewLabel && (
              <span className="upsolve-pill upsolve-pill--reviewing">
                <Clock size={11} /> {reviewLabel}
              </span>
            )}
            {item.status === 'upsolved' && (
              <span className="upsolve-pill upsolve-pill--upsolved">
                <Check size={11} /> Upsolved
              </span>
            )}
            {item.tags?.slice(0, 3).map((tag) => (
              <span key={tag} className="upsolve-pill">
                {tag}
              </span>
            ))}
          </div>
        </div>

        <div className="upsolve-actions">
          {item.link && (
            <a
              href={item.link}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary btn-sm"
            >
              Problem <ExternalLink size={12} />
            </a>
          )}
          {item.editorialLink && (
            <a
              href={item.editorialLink}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm"
            >
              Editorial
            </a>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={onToggleExpand}
            aria-expanded={expanded}
          >
            {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            {expanded ? 'Hide coach' : 'Workbench'}
          </button>
        </div>
      </div>

      {expanded && (
        <div className="upsolve-workbench">
          <div>
            <div className="upsolve-section-label">
              <Sparkles size={13} style={{ color: 'var(--accent)' }} />
              Progressive AI Coach (unlock one tier at a time)
            </div>
            <div className="upsolve-hint-tiers">
              {[
                { level: 1, label: '1. Direction' },
                { level: 2, label: '2. Key Insight & Verdict Fix' },
                { level: 3, label: '3. Algorithm Blueprint' },
              ].map((tier) => {
                const unlocked = Boolean(hints[`level${tier.level}`]);
                const selected = activeHintLevel === tier.level;
                return (
                  <button
                    key={tier.level}
                    type="button"
                    className={`btn btn-sm ${selected ? 'btn-primary' : unlocked ? 'btn-secondary' : 'btn-ghost'}`}
                    onClick={() => requestHint(tier.level)}
                    disabled={hintLoading !== 0}
                  >
                    {tier.label}
                  </button>
                );
              })}
            </div>

            {hintLoading !== 0 && (
              <div style={{ padding: '0.5rem 0' }}>
                <LatticeLoader
                  label={`Generating level ${hintLoading} hint`}
                  status="working"
                  pattern="orbit"
                  grid={3}
                  cellSize={4}
                  gap={2}
                  fontSize={12}
                />
              </div>
            )}

            {hintError && (
              <p style={{ fontSize: '0.82rem', color: 'var(--error)', margin: '0.25rem 0' }}>
                {hintError}
              </p>
            )}

            {hintLoading === 0 && activeHintText && (
              <div className="upsolve-hint-box">
                <ReactMarkdown>{activeHintText}</ReactMarkdown>
              </div>
            )}
          </div>

          <div>
            <div className="upsolve-section-label">What went wrong? (tracks recurring mistakes)</div>
            <div className="upsolve-mistake-chips">
              {MISTAKE_TAGS.map((tag) => {
                const selected = mistakes.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`upsolve-chip ${selected ? 'is-selected' : ''}`}
                    onClick={() => toggleMistake(tag)}
                    aria-pressed={selected}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="upsolve-notes-row">
            <div className="upsolve-section-label" style={{ marginBottom: 0 }}>
              Post-mortem note
            </div>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Write down the missing invariant, edge case, or complexity fix to remember next time..."
            />
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => persistUpdate({ notes })}
                disabled={saving}
              >
                {saving ? 'Saving...' : savedFlag ? 'Saved' : 'Save note'}
              </button>
            </div>
          </div>

          <div className="upsolve-workbench-footer">
            <div className="upsolve-schedule-group">
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginRight: '0.25rem' }}>
                Spaced review:
              </span>
              {REVIEW_INTERVALS.map((opt) => (
                <button
                  key={opt.days}
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => persistUpdate({ reviewIntervalDays: opt.days })}
                  disabled={saving}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {item.status !== 'upsolved' ? (
                <SpecularButton
                  type="button"
                  size="sm"
                  onClick={() => persistUpdate({ status: 'upsolved' })}
                  lineColor="#22c55e"
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Check size={13} /> Mark upsolved
                  </span>
                </SpecularButton>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => persistUpdate({ status: 'queued' })}
                  disabled={saving}
                >
                  <RotateCcw size={13} /> Re-queue
                </button>
              )}
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={dismiss}
                title="Remove from queue"
                aria-label="Remove from upsolve queue"
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

function PracticeReview() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'active';

  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(initialTab);
  const [query, setQuery] = useState('');
  const [expandedKey, setExpandedKey] = useState(null);
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newPlatform, setNewPlatform] = useState('codeforces');
  const [newLink, setNewLink] = useState('');
  const [newRating, setNewRating] = useState('');

  const hasCF = !!user?.codeforcesHandle;
  const hasLC = !!user?.leetcodeUsername;

  const fetchPracticeReview = useCallback(async () => {
    try {
      const res = await API.get('/cp/practice-review');
      setData(res.data);
      const list = res.data.items || [];
      setItems(list);
      if (list.length > 0) {
        setExpandedKey((prev) => prev || list[0].problemKey);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPracticeReview();
  }, [fetchPracticeReview]);

  const handleSavedItem = useCallback((savedDoc) => {
    setItems((prev) =>
      prev.map((it) => {
        if (it.problemKey !== savedDoc.problemKey) return it;
        const nextReviewAt = savedDoc.nextReviewAt ?? it.nextReviewAt;
        const status = savedDoc.status ?? it.status;
        const isDue = Boolean(
          status === 'reviewing' && nextReviewAt && new Date(nextReviewAt).getTime() <= Date.now()
        );
        return {
          ...it,
          ...savedDoc,
          status,
          nextReviewAt,
          isDue,
        };
      })
    );
  }, []);

  const handleRemovedItem = useCallback((problemKey) => {
    setItems((prev) => prev.filter((it) => it.problemKey !== problemKey));
  }, []);

  const handleAddProblem = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    try {
      const res = await API.put('/cp/upsolve', {
        title: newTitle.trim(),
        platform: newPlatform,
        link: newLink.trim(),
        rating: newRating ? Number(newRating) : null,
        status: 'queued',
      });
      const created = { ...res.data.item, isDue: false };
      setItems((prev) => [created, ...prev]);
      setExpandedKey(created.problemKey);
      setNewTitle('');
      setNewLink('');
      setNewRating('');
      setAdding(false);
    } catch {
      /* ignore */
    }
  };

  const summary = useMemo(() => {
    const mistakeCounts = new Map();
    let queuedCount = 0;
    let dueCount = 0;
    let upsolvedCount = 0;
    let activeCount = 0;
    for (const item of items) {
      if (item.status === 'queued') queuedCount++;
      if (item.isDue) dueCount++;
      if (item.status === 'upsolved') upsolvedCount++;
      if (item.status === 'queued' || item.status === 'reviewing') activeCount++;
      for (const m of item.mistakes || []) {
        mistakeCounts.set(m, (mistakeCounts.get(m) || 0) + 1);
      }
    }
    const topMistake = Array.from(mistakeCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    return { queuedCount, dueCount, upsolvedCount, activeCount, topMistake };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (tab === 'active' && item.status === 'upsolved') return false;
      if (tab === 'due' && !item.isDue) return false;
      if (tab === 'codeforces' && (item.platform !== 'codeforces' || item.status === 'upsolved')) return false;
      if (tab === 'leetcode' && (item.platform !== 'leetcode' || item.status === 'upsolved')) return false;
      if (tab === 'upsolved' && item.status !== 'upsolved') return false;
      if (!q) return true;
      return `${item.title} ${item.notes || ''} ${(item.tags || []).join(' ')} ${(item.mistakes || []).join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [items, tab, query]);

  if (loading) return <PracticeReviewSkeleton />;

  const failedPlatforms = data?.failedPlatforms || [];

  return (
    <div className="page upsolve-page">
      <div className="upsolve-head">
        <div>
          <SplitText
            text="Smart Upsolve Queue"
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
          <p style={{ color: 'var(--text-secondary)', marginTop: '0.35rem', fontSize: '0.9rem' }}>
            Turn failed attempts into mastered patterns with 3-level AI hints, mistake logs, and spaced review.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => setAdding((v) => !v)}
        >
          <Plus size={14} /> {adding ? 'Close' : 'Add problem'}
        </button>
      </div>

      {!hasCF && !hasLC && items.length === 0 && (
        <div className="dashboard-notice" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <span>Connect Codeforces or LeetCode in Profile settings to auto-import failed attempts, or add problems manually.</span>
          <Link to="/profile" className="btn btn-primary btn-sm">Open Profile</Link>
        </div>
      )}

      {failedPlatforms.map((p) => (
        <div key={p} className="error-msg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} />
          Could not load {p === 'codeforces' ? 'Codeforces' : 'LeetCode'} data. Run a sync and reload this page.
        </div>
      ))}

      <section className="metric-strip" aria-label="Upsolve summary">
        <div className="metric-cell">
          <span className="stat-value"><Counter value={summary.activeCount} fontSize={26} fontWeight={600} color="#fafafa" /></span>
          <span className="stat-label">Active Queue</span>
        </div>
        <div className="metric-cell">
          <span className="stat-value"><Counter value={summary.dueCount} fontSize={26} fontWeight={600} color={summary.dueCount > 0 ? '#fbbf24' : '#a1a1aa'} /></span>
          <span className="stat-label">Due for Review</span>
        </div>
        <div className="metric-cell">
          <span className="stat-value"><Counter value={summary.upsolvedCount} fontSize={26} fontWeight={600} color="#4ade80" /></span>
          <span className="stat-label">Upsolved</span>
        </div>
        <div className="metric-cell">
          <span className="stat-value" style={{ fontSize: '1.05rem', color: summary.topMistake ? '#93c5fd' : 'var(--text-muted)' }}>
            {summary.topMistake ? `${summary.topMistake[0]} (${summary.topMistake[1]})` : 'None yet'}
          </span>
          <span className="stat-label">Top Recurring Mistake</span>
        </div>
      </section>

      {adding && (
        <form className="upsolve-add-form" onSubmit={handleAddProblem}>
          <div className="upsolve-add-grid">
            <input
              className="form-input"
              placeholder="Problem title (e.g. D. Tree Jumps)"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
            <select
              className="form-input"
              value={newPlatform}
              onChange={(e) => setNewPlatform(e.target.value)}
            >
              <option value="codeforces">Codeforces</option>
              <option value="leetcode">LeetCode</option>
              <option value="custom">Custom</option>
            </select>
            <input
              className="form-input"
              placeholder="Problem URL (optional)"
              value={newLink}
              onChange={(e) => setNewLink(e.target.value)}
            />
            <input
              className="form-input"
              type="number"
              placeholder="Rating"
              value={newRating}
              onChange={(e) => setNewRating(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button type="submit" className="btn btn-primary btn-sm">Add to Queue</button>
          </div>
        </form>
      )}

      <div className="upsolve-controls">
        <RubberSegment
          ariaLabel="Filter upsolve queue"
          value={tab}
          onChange={setTab}
          size="sm"
          equalSlots={false}
          items={[
            { value: 'active', label: `Active (${summary.activeCount})` },
            { value: 'due', label: `Due (${summary.dueCount})` },
            { value: 'codeforces', label: 'Codeforces' },
            { value: 'leetcode', label: 'LeetCode' },
            { value: 'upsolved', label: `Upsolved (${summary.upsolvedCount})` },
          ]}
        />

        <label className="upsolve-search-wrap" aria-label="Search upsolve queue">
          <Search size={14} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by problem, tag, or note..."
          />
        </label>
      </div>

      {filteredItems.length === 0 ? (
        <div className="empty-state">
          {tab === 'upsolved' ? (
            <Trophy size={34} style={{ color: 'var(--success)', marginBottom: '0.85rem' }} />
          ) : (
            <BookOpen size={34} style={{ color: 'var(--accent)', marginBottom: '0.85rem' }} />
          )}
          <h3>{tab === 'due' ? 'Nothing due for spaced review right now' : 'No matching problems in this view'}</h3>
          <p style={{ maxWidth: '46ch', margin: '0.35rem auto 0' }}>
            {tab === 'due'
              ? 'Schedule any problem for 1d, 3d, 7d, or 14d review inside its Workbench to reinforce retention.'
              : 'Sync your Codeforces/LeetCode handles or click Add problem above to queue one manually.'}
          </p>
        </div>
      ) : (
        <div className="upsolve-list">
          {filteredItems.map((item) => (
            <UpsolveCard
              key={item.problemKey}
              item={item}
              expanded={expandedKey === item.problemKey}
              onToggleExpand={() =>
                setExpandedKey((prev) => (prev === item.problemKey ? null : item.problemKey))
              }
              onSaved={handleSavedItem}
              onRemoved={handleRemovedItem}
            />
          ))}
        </div>
      )}

      {data?.lastSyncedAt && (
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '1.25rem' }}>
          Last synced: {new Date(data.lastSyncedAt).toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default PracticeReview;
