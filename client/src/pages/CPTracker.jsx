import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { Star, Activity } from 'lucide-react';
import { CPSkeleton } from '../components/SkeletonLoaders';
import SplitText from '../components/reactbits/SplitText';
import Counter from '../components/reactbits/Counter';
import AnimatedList from '../components/reactbits/AnimatedList';
import SpecularButton from '../components/reactbits/SpecularButton';

function SkillDecayWidget({ items }) {
  if (!items || items.length === 0) return null;

  return (
    <div className="cp-section" style={{ marginTop: '2.5rem' }}>
      <h3 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Activity size={18} style={{ color: 'var(--accent)' }} />
        Skill Decay Monitor
      </h3>
      <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
        Languages and algorithmic tags untouched for more than 10 days are flagged below with practice links.
      </p>
      <AnimatedList
        items={items.map((skill, i) => ({ ...skill, id: `${skill.name}-${i}` }))}
        animation="slide"
        theme="dark"
        width="100%"
        maxHeight={420}
        frame
        showGradients={false}
        accentColor="#3b82f6"
        onItemSelect={(skill) => {
          if (skill?.daysSince > 10 && skill?.recommendation) {
            window.open(skill.recommendation, '_blank', 'noopener,noreferrer');
          }
        }}
        renderItem={(skill) => {
          const isDecaying = skill.daysSince > 10 && skill.daysSince <= 30;
          const isRusty = skill.daysSince > 30;

          let color = '#22c55e';
          let fillPct = 100;

          if (isDecaying) {
            color = '#eab308';
            fillPct = Math.max(30, 100 - ((skill.daysSince - 10) / 20) * 70);
          } else if (isRusty) {
            color = '#ef4444';
            fillPct = Math.max(5, 30 - ((skill.daysSince - 30) / 30) * 25);
          }

          return (
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap', width: '100%' }}>
              <div style={{ minWidth: '140px' }}>
                <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-primary)', textTransform: 'capitalize' }} title={skill.name}>
                  {skill.name}
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {skill.type === 'tag' ? 'Topic tag' : 'Language'} ({skill.daysSince} days ago)
                </div>
              </div>

              <div style={{ flex: 1, minWidth: '120px', height: '6px', background: 'rgba(255,255,255,0.06)', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ width: `${fillPct}%`, height: '100%', background: color }} />
              </div>

              {skill.daysSince > 10 && (
                <a
                  href={skill.recommendation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-secondary btn-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  Practice
                </a>
              )}
            </div>
          );
        }}
      />
    </div>
  );
}

function CPTracker() {
  const { user } = useAuth();
  const [cfStats, setCfStats] = useState(null);
  const [cfSubmissions, setCfSubmissions] = useState([]);
  const [lcStats, setLcStats] = useState(null);
  const [lcSubmissions, setLcSubmissions] = useState([]);
  const [skillDecay, setSkillDecay] = useState({ items: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const hasCF = !!user?.codeforcesHandle;
  const hasLC = !!user?.leetcodeUsername;

  const fetchCPData = useCallback(async () => {
    try {
      const promises = [];

      if (hasCF) {
        promises.push(
          API.get('/cp/stats').then((r) => setCfStats(r.data)),
          API.get('/cp/submissions').then((r) => setCfSubmissions(r.data))
        );
      }

      if (hasLC) {
        promises.push(
          API.get('/cp/leetcode').then((r) => setLcStats(r.data)),
          API.get('/cp/leetcode/submissions').then((r) => setLcSubmissions(r.data)).catch(() => null)
        );
      }

      promises.push(
        API.get('/cp/skills/decay').then(r => setSkillDecay(r.data)).catch(() => null)
      );

      await Promise.allSettled(promises);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to fetch CP data');
    } finally {
      setLoading(false);
    }
  }, [hasCF, hasLC]);

  useEffect(() => {
    if (!hasCF && !hasLC) {
      setLoading(false);
      return;
    }
    fetchCPData();
  }, [hasCF, hasLC, fetchCPData]);

  if (loading) {
    return <CPSkeleton />;
  }

  if (!hasCF && !hasLC) {
    return (
      <div className="page cp-page">
        <div className="empty-state">
          <h2>Connect competitive programming accounts</h2>
          <p>Set your Codeforces handle or LeetCode username in profile settings to view contest history and submissions.</p>
          <Link to="/profile" className="btn btn-primary">Open Profile Settings</Link>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="page cp-page">
        <div className="empty-state">
          <h2>Unable to load competitive programming data</h2>
          <p>{error}</p>
          <SpecularButton type="button" size="sm" onClick={fetchCPData}>Retry</SpecularButton>
        </div>
      </div>
    );
  }

  return (
    <div className="page cp-page">
      <SplitText
        text="Competitive Programming"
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

      {hasCF && cfStats && (
        <>
          <h2 className="section-title">Codeforces ({cfStats.userInfo.handle})</h2>
          <div className="metric-strip">
            <div className="metric-cell">
              <span className="stat-value"><Counter value={cfStats.userInfo.rating || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Current rating</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={cfStats.userInfo.maxRating || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Peak rating</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value cf-rank">{cfStats.userInfo.rank}</span>
              <span className="stat-label">Rank</span>
            </div>
            <div className="metric-cell">
              <span className="stat-value"><Counter value={cfStats.ratingHistory.length || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Rated contests</span>
            </div>
          </div>

          {cfStats.ratingHistory.length > 0 && (
            <div className="cp-section">
              <h4>Recent contests</h4>
              <AnimatedList
                items={cfStats.ratingHistory.slice(-5).reverse().map((c) => ({ ...c, id: c.contestId }))}
                animation="slide"
                theme="dark"
                width="100%"
                maxHeight={340}
                frame
                showGradients={false}
                accentColor="#3b82f6"
                renderItem={(c) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '1rem' }}>
                    <div className="contest-info">
                      <span className="contest-name">{c.contestName}</span>
                      <span className="contest-rank">Rank #{c.rank}</span>
                    </div>
                    <div className="contest-rating">
                      <span className={`rating-change ${c.ratingChange >= 0 ? 'positive' : 'negative'}`}>
                        {c.ratingChange >= 0 ? '+' : ''}{c.ratingChange}
                      </span>
                      <span className="new-rating">Rating {c.newRating}</span>
                    </div>
                  </div>
                )}
              />
            </div>
          )}

          {cfSubmissions.length > 0 && (
            <div className="cp-section">
              <h4>Recent submissions</h4>
              <AnimatedList
                items={cfSubmissions.slice(0, 10)}
                animation="fade"
                theme="dark"
                width="100%"
                maxHeight={420}
                frame
                showGradients
                accentColor="#3b82f6"
                renderItem={(sub) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '1rem', flexWrap: 'wrap' }}>
                    <div className="submission-info">
                      <span className="submission-problem">
                        {sub.problem.index}. {sub.problem.name}
                      </span>
                      {sub.problem.rating && (
                        <span className="submission-difficulty" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Star size={11} /> {sub.problem.rating}
                        </span>
                      )}
                    </div>
                    <div className="submission-meta">
                      <span className={`verdict ${sub.verdict === 'OK' ? 'accepted' : 'rejected'}`}>
                        {sub.verdict === 'OK' ? 'Accepted' : sub.verdict}
                      </span>
                      <span className="submission-lang">{sub.language}</span>
                    </div>
                  </div>
                )}
              />
            </div>
          )}
        </>
      )}

      {hasLC && lcStats && (
        <>
          <h2 className="section-title lc-title">LeetCode ({lcStats.username})</h2>
          <div className="metric-strip">
            <div className="metric-cell">
              <span className="stat-value"><Counter value={lcStats.solved.all || 0} fontSize={28} fontWeight={600} color="#fafafa" /></span>
              <span className="stat-label">Total solved</span>
            </div>
            <div className="metric-cell lc-easy">
              <span className="stat-value"><Counter value={lcStats.solved.easy || 0} fontSize={28} fontWeight={600} color="#4ade80" /></span>
              <span className="stat-label">Easy</span>
            </div>
            <div className="metric-cell lc-medium">
              <span className="stat-value"><Counter value={lcStats.solved.medium || 0} fontSize={28} fontWeight={600} color="#facc15" /></span>
              <span className="stat-label">Medium</span>
            </div>
            <div className="metric-cell lc-hard">
              <span className="stat-value"><Counter value={lcStats.solved.hard || 0} fontSize={28} fontWeight={600} color="#f87171" /></span>
              <span className="stat-label">Hard</span>
            </div>
          </div>

          {lcStats.ranking > 0 && (
            <p className="lc-ranking">
              Global ranking: <strong>#{lcStats.ranking.toLocaleString()}</strong>
            </p>
          )}

          {lcSubmissions.length > 0 && (
            <div className="cp-section">
              <h4>Recent submissions</h4>
              <AnimatedList
                items={lcSubmissions.slice(0, 10).map((sub, i) => ({ ...sub, id: `${sub.title}-${i}` }))}
                animation="fade"
                theme="dark"
                width="100%"
                maxHeight={420}
                frame
                showGradients
                accentColor="#3b82f6"
                onItemSelect={(sub) => {
                  if (sub?.link) window.open(sub.link, '_blank', 'noopener,noreferrer');
                }}
                renderItem={(sub) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: '1rem', flexWrap: 'wrap' }}>
                    <div className="submission-info">
                      <span className="submission-problem">{sub.title}</span>
                      <span className="submission-lang">{sub.lang}</span>
                    </div>
                    <div className="submission-meta">
                      <span className={`verdict ${sub.status === 'Accepted' ? 'accepted' : 'rejected'}`}>
                        {sub.status}
                      </span>
                      <span className="submission-lang">{timeAgo(sub.submittedAt)}</span>
                    </div>
                  </div>
                )}
              />
            </div>
          )}
        </>
      )}

      <SkillDecayWidget items={skillDecay.items} />
    </div>
  );
}

function timeAgo(dateStr) {
  const seconds = Math.floor((Date.now() - new Date(dateStr)) / 1000);
  if (seconds < 60) return 'just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return `${Math.floor(seconds / 86400)}d ago`;
}

export default CPTracker;
