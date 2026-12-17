import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import API from '../api/axios';
import { AlertTriangle, BookOpen, Trophy } from 'lucide-react';
import { PracticeReviewSkeleton } from '../components/SkeletonLoaders';
import SplitText from '../components/reactbits/SplitText';
import AnimatedList from '../components/reactbits/AnimatedList';

function PracticeReview() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const hasCF = !!user?.codeforcesHandle;
  const hasLC = !!user?.leetcodeUsername;

  const fetchPracticeReview = useCallback(async () => {
    try {
      const res = await API.get('/cp/practice-review');
      setData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!hasCF && !hasLC) {
      setLoading(false);
      return;
    }
    fetchPracticeReview();
  }, [hasCF, hasLC, fetchPracticeReview]);

  if (loading) return <PracticeReviewSkeleton />;

  if (!hasCF && !hasLC) {
    return (
      <div className="page cp-page">
        <div className="empty-state">
          <BookOpen size={36} style={{ color: 'var(--accent)', marginBottom: '0.85rem' }} />
          <h2>Connect competitive programming accounts</h2>
          <p>Add your Codeforces handle or LeetCode username in profile settings to review unsolved attempts.</p>
          <Link to="/profile" className="btn btn-primary">Open Profile Settings</Link>
        </div>
      </div>
    );
  }

  const cfProblems = data?.codeforces || [];
  const lcProblems = data?.leetcode || [];
  const failedPlatforms = data?.failedPlatforms || [];
  const hasNoFailures = cfProblems.length === 0 && lcProblems.length === 0 && failedPlatforms.length === 0;

  return (
    <div className="page cp-page">
      <SplitText
        text="Practice Review"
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
      <p style={{ color: 'var(--text-secondary)', marginTop: '0.4rem', marginBottom: '1.75rem', fontSize: '0.9rem' }}>
        Problems you attempted without an accepted verdict, paired with editorial references.
      </p>

      {failedPlatforms.map(p => (
        <div key={p} className="error-msg" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <AlertTriangle size={16} />
          Could not load {p === 'codeforces' ? 'Codeforces' : 'LeetCode'} data. Run a sync and reload this page.
        </div>
      ))}

      {hasNoFailures && (
        <div className="empty-state">
          <Trophy size={36} style={{ color: 'var(--success)', marginBottom: '0.85rem' }} />
          <h3>No unsolved attempts found</h3>
          <p>Recent non-accepted submissions will appear here after your next platform sync.</p>
        </div>
      )}

      {cfProblems.length > 0 && (
        <div className="cp-section">
          <h2 className="section-title" style={{ marginTop: 0 }}>Codeforces attempts</h2>
          <AnimatedList
            items={cfProblems.map((p, i) => ({ ...p, id: `cf-${i}` }))}
            animation="slide"
            theme="dark"
            width="100%"
            maxHeight={420}
            frame
            showGradients={false}
            accentColor="#3b82f6"
            renderItem={(p) => (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ fontWeight: 500, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    {p.index}. {p.name}
                  </div>
                  <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.78rem', color: 'var(--text-muted)', alignItems: 'center' }}>
                    {p.rating && <span>Difficulty {p.rating}</span>}
                    <span className={`verdict ${p.verdict === 'OK' ? 'accepted' : 'rejected'}`}>
                      {p.verdict}
                    </span>
                  </div>
                </div>
                <a href={p.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                  Open problem
                </a>
              </div>
            )}
          />
        </div>
      )}

      {lcProblems.length > 0 && (
        <div className="cp-section">
          <h2 className="section-title">LeetCode attempts</h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>
            Derived from your last 20 LeetCode submissions.
          </p>
          <AnimatedList
            items={lcProblems.map((p, i) => ({ ...p, id: `lc-${i}` }))}
            animation="slide"
            theme="dark"
            width="100%"
            maxHeight={420}
            frame
            showGradients={false}
            accentColor="#3b82f6"
            renderItem={(p) => (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', flexWrap: 'wrap', gap: '0.75rem' }}>
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ fontWeight: 500, fontSize: '0.92rem', color: 'var(--text-primary)', marginBottom: '0.25rem' }}>
                    {p.title}
                  </div>
                  <span className="verdict rejected">{p.verdict}</span>
                </div>
                <div style={{ display: 'flex', gap: '0.6rem' }}>
                  <a href={p.link} target="_blank" rel="noopener noreferrer" className="btn btn-secondary btn-sm">
                    Problem
                  </a>
                  <a href={p.editorialLink} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-sm">
                    Editorial
                  </a>
                </div>
              </div>
            )}
          />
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
