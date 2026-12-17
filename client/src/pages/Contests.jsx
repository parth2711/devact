import { useState, useEffect } from 'react';
import API from '../api/axios';
import { ContestsSkeleton } from '../components/SkeletonLoaders';
import { Calendar, Clock, Trophy } from 'lucide-react';
import RubberSegment from '../components/reactbits/RubberSegment';
import AnimatedList from '../components/reactbits/AnimatedList';
import SplitText from '../components/reactbits/SplitText';

const PLATFORM_LABELS = {
  codeforces: { color: '#60a5fa', label: 'Codeforces' },
  leetcode: { color: '#eab308', label: 'LeetCode' },
};

function formatDuration(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

function formatCountdown(startTime) {
  const diff = new Date(startTime) - Date.now();
  if (diff <= 0) return 'Starting now';
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const minutes = Math.floor((diff % 3600000) / 60000);
  if (days > 0) return `Starts in ${days}d ${hours}h`;
  if (hours > 0) return `Starts in ${hours}h ${minutes}m`;
  return `Starts in ${minutes}m`;
}

function ContestRow({ contest }) {
  const platform = PLATFORM_LABELS[contest.platform] || PLATFORM_LABELS.codeforces;
  const startDate = new Date(contest.startTime);
  const [countdown, setCountdown] = useState(formatCountdown(contest.startTime));

  useEffect(() => {
    const t = setInterval(() => setCountdown(formatCountdown(contest.startTime)), 60000);
    return () => clearInterval(t);
  }, [contest.startTime]);

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', width: '100%', padding: '0.25rem 0' }}>
      <div style={{ flex: 1, minWidth: '220px' }}>
        <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.35rem', lineHeight: 1.35 }}>
          {contest.name}
        </div>

        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.8rem', color: 'var(--text-muted)', alignItems: 'center' }}>
          <span style={{ color: platform.color, fontWeight: 600 }}>{platform.label}</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Calendar size={13} />
            {startDate.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} at{' '}
            {startDate.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
            <Clock size={13} />
            {formatDuration(contest.durationSeconds)}
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flexShrink: 0 }}>
        <span style={{ fontSize: '0.82rem', fontWeight: 500, color: 'var(--text-secondary)', fontFamily: 'var(--font-mono)' }}>
          {countdown}
        </span>
        <a
          href={contest.registerUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-secondary btn-sm"
          onClick={(e) => e.stopPropagation()}
        >
          Register
        </a>
      </div>
    </div>
  );
}

function Contests() {
  const [contests, setContests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    API.get('/contests')
      .then((r) => setContests(r.data))
      .catch(() => null)
      .finally(() => setLoading(false));
  }, []);

  const filtered = filter === 'all' ? contests : contests.filter((c) => c.platform === filter);

  return (
    <div className="page" style={{ maxWidth: '820px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: '1.75rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <SplitText
            text="Contest Calendar"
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
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.25rem' }}>Upcoming scheduled rounds on Codeforces and LeetCode</p>
        </div>

        <RubberSegment
          ariaLabel="Filter contests by platform"
          value={filter}
          onChange={setFilter}
          size="sm"
          items={[
            { value: 'all', label: 'All' },
            { value: 'codeforces', label: 'Codeforces' },
            { value: 'leetcode', label: 'LeetCode' },
          ]}
        />
      </div>

      {loading && <ContestsSkeleton />}

      {!loading && filtered.length === 0 && (
        <div className="empty-state">
          <Trophy size={36} style={{ color: 'var(--accent)', marginBottom: '0.85rem' }} />
          <h3>No upcoming contests scheduled</h3>
          <p>Upcoming rounds will appear here as soon as they are published by Codeforces or LeetCode.</p>
        </div>
      )}

      {!loading && filtered.length > 0 && (
        <AnimatedList
          items={filtered.map((c) => ({ ...c, id: `${c.platform}-${c.id}` }))}
          animation="slide"
          theme="dark"
          width="100%"
          maxHeight={580}
          frame
          showGradients={false}
          accentColor="#3b82f6"
          onItemSelect={(c) => {
            if (c?.registerUrl) window.open(c.registerUrl, '_blank', 'noopener,noreferrer');
          }}
          renderItem={(c) => <ContestRow contest={c} />}
        />
      )}
    </div>
  );
}

export default Contests;
