import { useState, useEffect, useMemo } from 'react';
import API from '../api/axios';
import { BookOpen, Save, Trash2, Tag, ChevronDown, ChevronUp, Check } from 'lucide-react';
import { JournalEntrySkeleton } from '../components/SkeletonLoaders';
import Folder from '../components/reactbits/Folder';
import SplitText from '../components/reactbits/SplitText';
import SpecularButton from '../components/reactbits/SpecularButton';
import BorderGlow from '../components/reactbits/BorderGlow';

const MOODS = [
  { value: 'great', label: 'Great' },
  { value: 'good', label: 'Good' },
  { value: 'okay', label: 'Okay' },
  { value: 'bad', label: 'Rough' },
];

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function formatDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
    weekday: 'long', month: 'long', day: 'numeric', year: 'numeric',
  });
}

function formatShortDate(dateStr) {
  return new Date(dateStr + 'T00:00:00').toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  });
}

function Journal() {
  const [todayEntry, setTodayEntry] = useState(null);
  const [content, setContent] = useState('');
  const [mood, setMood] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [history, setHistory] = useState([]);
  const [histLoading, setHistLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    API.get('/journal/today').then((r) => {
      if (r.data) {
        setTodayEntry(r.data);
        setContent(r.data.content);
        setMood(r.data.mood || '');
        setTags(r.data.tags || []);
      }
    }).catch(() => null);

    API.get('/journal').then((r) => {
      setHistory(r.data);
    }).catch(() => null).finally(() => setHistLoading(false));
  }, []);

  const handleSave = async () => {
    if (!content.trim()) return;
    setSaving(true);
    setSaved(false);
    try {
      const r = await API.put('/journal/today', { content, mood, tags });
      setTodayEntry(r.data);
      setHistory(prev => {
        const others = prev.filter(e => e.date !== r.data.date);
        return [r.data, ...others].sort((a, b) => b.date.localeCompare(a.date));
      });
      setSaveError('');
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setSaveError(err.response?.data?.message || 'Failed to save. Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete today's entry?")) return;
    await API.delete('/journal/today').catch(() => null);
    setTodayEntry(null);
    setContent('');
    setMood('');
    setTags([]);
    setHistory(prev => prev.filter(e => e.date !== todayStr()));
  };

  const addTag = (e) => {
    if ((e.key === 'Enter' || e.key === ',') && tagInput.trim()) {
      e.preventDefault();
      const newTag = tagInput.trim().replace(/,/g, '');
      if (!tags.includes(newTag)) setTags([...tags, newTag]);
      setTagInput('');
    }
  };

  const removeTag = (t) => setTags(tags.filter((x) => x !== t));

  const recentSlice = useMemo(() => history.slice(0, 6), [history]);
  const folderItems = useMemo(
    () =>
      recentSlice.map((entry) => ({
        title: formatShortDate(entry.date),
        description: entry.content.length > 72 ? `${entry.content.slice(0, 72)}...` : entry.content,
      })),
    [recentSlice]
  );

  const handleFolderSelect = (_, index) => {
    const entry = recentSlice[index];
    if (!entry) return;
    setExpandedId(entry._id);
    const el = document.getElementById(`journal-entry-${entry._id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  };

  return (
    <div className="page" style={{ maxWidth: '760px' }}>
      <div style={{ marginBottom: '1.75rem' }}>
        <SplitText
          text="Developer Journal"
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
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>
          {formatDate(todayStr())}
        </p>
      </div>

      <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08}>
      <div className="dashboard-card" style={{ border: 'none', background: 'transparent' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <span style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={16} /> Today&apos;s log
          </span>
          {todayEntry && (
            <button type="button" onClick={handleDelete} aria-label="Delete today's entry" style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}>
              <Trash2 size={15} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          {MOODS.map((m) => (
            <button
              type="button"
              key={m.value}
              onClick={() => setMood(mood === m.value ? '' : m.value)}
              className="btn btn-sm"
              style={{
                background: mood === m.value ? 'var(--accent-dim)' : 'var(--bg-base)',
                borderColor: mood === m.value ? 'var(--accent)' : 'var(--border)',
                color: mood === m.value ? 'var(--accent-hover)' : 'var(--text-secondary)',
              }}
            >
              {m.label}
            </button>
          ))}
        </div>

        <textarea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Document what you built, debugged, or practiced today..."
          rows={5}
          maxLength={2000}
          className="form-input"
          style={{ resize: 'vertical', lineHeight: 1.6 }}
        />
        <div style={{ textAlign: 'right', fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
          {content.length}/2000
        </div>

        <div style={{ marginTop: '0.75rem' }}>
          {tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '0.6rem' }}>
              {tags.map((t) => (
                <span key={t} className="badge" style={{ gap: '0.35rem' }}>
                  <Tag size={10} /> {t}
                  <button type="button" onClick={() => removeTag(t)} aria-label={`Remove ${t}`} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 0, lineHeight: 1 }}>
                    x
                  </button>
                </span>
              ))}
            </div>
          )}
          <input
            value={tagInput}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={addTag}
            placeholder="Add tags separated by Enter (e.g. graphs, refactor, api)"
            className="form-input"
            style={{ fontSize: '0.84rem' }}
          />
        </div>

        {saveError && (
          <p className="error-msg" style={{ marginTop: '0.75rem', marginBottom: 0 }}>{saveError}</p>
        )}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1rem' }}>
          <SpecularButton
            type="button"
            size="sm"
            onClick={handleSave}
            disabled={saving || !content.trim()}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}>
              <Save size={14} />
              {saving ? 'Saving...' : saved ? <><Check size={14} /> Saved</> : 'Save Entry'}
            </span>
          </SpecularButton>
        </div>
      </div>
      </BorderGlow>

      <div style={{ height: '1.75rem' }} />

      {!histLoading && folderItems.length > 0 && (
        <section
          aria-label="Recent entries folder"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '2rem',
            padding: '2.25rem 1.75rem',
            marginBottom: '2rem',
            border: '1px solid var(--border)',
            borderRadius: 'var(--r-md)',
            background: 'var(--bg-surface)',
          }}
        >
          <div style={{ flex: '1 1 240px' }}>
            <h2 style={{ fontSize: '1.05rem', fontWeight: 600, marginBottom: '0.45rem' }}>
              Entry Archive Folder
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.6 }}>
              Click the folder to fan out your {folderItems.length} most recent entries, drag sheets across the surface, or click a page to expand its full text below.
            </p>
          </div>
          <div style={{ minWidth: '280px', display: 'flex', justifyContent: 'center', padding: '1.25rem 1rem 0.5rem' }}>
            <Folder
              label="Archive"
              items={folderItems}
              mode="flap"
              variant="solid"
              layout="spread"
              color="#3b82f6"
              paperColor="#e4e4e7"
              theme="dark"
              size={1.08}
              intro={false}
              zoomOnClick={false}
              onItemClick={handleFolderSelect}
            />
          </div>
        </section>
      )}

      <h2 className="section-title" style={{ marginTop: 0 }}>Recent Entries</h2>

      {histLoading && <JournalEntrySkeleton />}

      {!histLoading && history.length === 0 && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', padding: '1.5rem 0' }}>
          No entries recorded yet. Save your first note above to start building a log.
        </p>
      )}

      {!histLoading && history.length > 0 && (
        <div className="structured-list">
          {history.map((entry) => {
            const isOpen = expandedId === entry._id;
            return (
              <div id={`journal-entry-${entry._id}`} key={entry._id} style={{ borderBottom: '1px solid var(--border)' }}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : entry._id)}
                  style={{
                    width: '100%',
                    background: isOpen ? 'var(--bg-elevated)' : 'none',
                    border: 'none',
                    padding: '0.9rem 1.15rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    cursor: 'pointer',
                    color: 'var(--text-primary)',
                    textAlign: 'left',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.86rem', fontWeight: 500 }}>{formatDate(entry.date)}</span>
                    {entry.mood && <span className="badge">{MOODS.find((m) => m.value === entry.mood)?.label}</span>}
                    {entry.tags?.length > 0 && (
                      <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {entry.tags.slice(0, 3).join(', ')}
                      </span>
                    )}
                  </div>
                  {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                </button>

                {isOpen && (
                  <div style={{
                    padding: '0.85rem 1.15rem 1rem',
                    color: 'var(--text-secondary)',
                    fontSize: '0.88rem',
                    lineHeight: 1.65,
                    borderTop: '1px solid var(--border)',
                    whiteSpace: 'pre-wrap',
                  }}>
                    {entry.content}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Journal;
