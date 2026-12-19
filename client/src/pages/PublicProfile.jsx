import { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Flame, Copy, Check, Github } from 'lucide-react';
import { PublicProfileSkeleton } from '../components/SkeletonLoaders';
import CubeRoomBackground from '../components/CubeRoomBackground';
import useCubeScrollPlanes from '../hooks/useCubeScrollPlanes';
import Counter from '../components/reactbits/Counter';
import SpecularButton from '../components/reactbits/SpecularButton';
import BorderGlow from '../components/reactbits/BorderGlow';
import SplitText from '../components/reactbits/SplitText';
import AnimatedList from '../components/reactbits/AnimatedList';

const CF_RANK_COLORS = {
  legendary: '#ef4444', grandmaster: '#f87171', master: '#fb923c',
  candidate: '#c084fc', expert: '#60a5fa', specialist: '#2dd4bf',
  pupil: '#4ade80', newbie: '#a1a1aa',
};
function cfColor(rank = '') {
  const key = Object.keys(CF_RANK_COLORS).find(k => rank.toLowerCase().includes(k));
  return key ? CF_RANK_COLORS[key] : '#a1a1aa';
}

const LANG_COLORS = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
  Java: '#b07219', 'C++': '#f34b7d', Go: '#00ADD8', Rust: '#dea584',
  Ruby: '#701516', Swift: '#F05138', Kotlin: '#A97BFF',
  HTML: '#e34c26', CSS: '#563d7c', 'C#': '#178600', C: '#555555',
};
function langColor(lang) { return LANG_COLORS[lang] || '#60a5fa'; }

function Section({ title, children }) {
  return (
    <div data-cube-slot style={{ marginTop: '1.1rem' }}>
      <section data-cube-plane className="cube-panel-card">
        {title && (
          <h2 style={{ fontSize: '0.95rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '1rem' }}>
            {title}
          </h2>
        )}
        {children}
      </section>
    </div>
  );
}

export default function PublicProfile() {
  const { username } = useParams();
  const contentRef = useRef(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPrivate, setIsPrivate] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  const ready = !loading && !notFound && !isPrivate && Boolean(profile);
  useCubeScrollPlanes(contentRef, ready, username);

  useEffect(() => {
    fetch(`/api/u/${username}`)
      .then(async r => {
        const d = await r.json();
        if (r.status === 404) setNotFound(true);
        else if (r.status === 403) setIsPrivate(true);
        else setProfile(d);
      })
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [username]);

  const share = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (loading) {
    return (
      <div className="cube-room-stage">
        <CubeRoomBackground />
        <div className="cube-room-content">
          <PublicProfileSkeleton />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="cube-room-stage">
        <CubeRoomBackground />
        <div className="page auth-page cube-room-content" style={{ flexDirection: 'column', gap: '1rem', textAlign: 'center' }}>
          <div className="cube-panel-card" style={{ maxWidth: '460px' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>This developer profile was not found</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              No public account is registered under <strong>@{username}</strong>.
            </p>
            <Link to="/" className="btn btn-primary">Return to home page</Link>
          </div>
        </div>
      </div>
    );
  }

  if (isPrivate) {
    return (
      <div className="cube-room-stage">
        <CubeRoomBackground />
        <div className="page auth-page cube-room-content" style={{ flexDirection: 'column', gap: '1rem', textAlign: 'center' }}>
          <div className="cube-panel-card" style={{ maxWidth: '460px' }}>
            <h2 style={{ marginBottom: '0.5rem' }}>This profile is set to private</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              The owner of <strong>@{username}</strong> has restricted public access.
            </p>
            <Link to="/" className="btn btn-primary">Return to home page</Link>
          </div>
        </div>
      </div>
    );
  }

  const { github, codeforces, leetcode, wakatime, stackoverflow, packages, streak } = profile;

  return (
    <div className="cube-room-stage">
      <CubeRoomBackground />
      <div ref={contentRef} className="page cube-room-content" style={{ maxWidth: '760px' }}>
        <div data-cube-slot>
          <div data-cube-plane>
            <BorderGlow borderRadius={10} glowIntensity={0.35} fillOpacity={0.08} backgroundColor="rgba(15, 16, 21, 0.84)">
              <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap', padding: '1.25rem 1.35rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                  {profile.avatar
                    ? <img src={profile.avatar} alt={profile.name} style={{ width: 56, height: 56, borderRadius: '8px', border: '1px solid var(--border-strong)' }} />
                    : <div style={{ width: 56, height: 56, borderRadius: '8px', background: 'var(--bg-elevated)', border: '1px solid var(--border-strong)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.35rem', fontWeight: 600, color: 'var(--text-primary)' }}>{profile.name?.[0]?.toUpperCase()}</div>
                  }
                  <div>
                    <SplitText text={profile.name} tag="h1" trigger="load" splitType="words" duration={0.4} delay={18} from={{ opacity: 0.15, y: 12 }} textAlign="left" mask />
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', margin: '0.1rem 0 0' }}>@{profile.username}</p>
                    {github?.username && (
                      <a
                        href={`https://github.com/${github.username}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}
                      >
                        <Github size={12} /> {github.username}
                      </a>
                    )}
                  </div>
                </div>
                <SpecularButton type="button" size="sm" onClick={share}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                    {copied ? <Check size={13} /> : <Copy size={13} />}
                    {copied ? 'Link copied' : 'Copy profile link'}
                  </span>
                </SpecularButton>
              </header>
            </BorderGlow>
          </div>
        </div>

        {(github || codeforces || leetcode || wakatime) && (
          <div data-cube-slot style={{ marginTop: '1.1rem' }}>
            <div data-cube-plane className="metric-strip" style={{ marginBottom: 0 }}>
              {github && (
                <>
                  <div className="metric-cell">
                    <span className="stat-value"><Counter value={github.repos || 0} fontSize={26} fontWeight={600} color="#fafafa" /></span>
                    <span className="stat-label">Repositories</span>
                  </div>
                  <div className="metric-cell">
                    <span className="stat-value"><Counter value={github.totalStars || 0} fontSize={26} fontWeight={600} color="#fafafa" /></span>
                    <span className="stat-label">Stars</span>
                  </div>
                  <div className="metric-cell">
                    <span className="stat-value"><Counter value={github.followers || 0} fontSize={26} fontWeight={600} color="#fafafa" /></span>
                    <span className="stat-label">Followers</span>
                  </div>
                </>
              )}
              {codeforces && (
                <div className="metric-cell">
                  <span className="stat-value"><Counter value={codeforces.rating || 0} fontSize={26} fontWeight={600} color={cfColor(codeforces.rank)} /></span>
                  <span className="stat-label">{codeforces.rank || 'Codeforces'}</span>
                </div>
              )}
              {leetcode && (
                <div className="metric-cell">
                  <span className="stat-value"><Counter value={leetcode.totalSolved || 0} fontSize={26} fontWeight={600} color="#fafafa" /></span>
                  <span className="stat-label">LeetCode solved</span>
                </div>
              )}
              {wakatime?.totalSeconds > 0 && (
                <div className="metric-cell">
                  <span className="stat-value">{Math.round(wakatime.totalSeconds / 3600)}h</span>
                  <span className="stat-label">Weekly coding time</span>
                </div>
              )}
            </div>
          </div>
        )}

        {streak && (
          <Section title="Coding streak">
            <div style={{ display: 'flex', gap: '2.5rem', flexWrap: 'wrap' }}>
              {[
                ['Current streak', streak.currentStreak, streak.currentStreak > 0 ? '#f97316' : '#a1a1aa'],
                ['Best streak', streak.longestStreak, '#fafafa'],
                ['Active days', streak.totalActiveDays, '#fafafa'],
              ].map(([label, val, color]) => (
                <div key={label}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                    <Counter value={val || 0} fontSize={26} fontWeight={600} color={color} />
                    {label === 'Current streak' && val > 0 && <Flame size={16} style={{ color: '#f97316' }} />}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{label}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {leetcode && (
          <Section title="LeetCode breakdown">
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', gap: '2rem' }}>
                {[['Easy', leetcode.easy, '#4ade80'], ['Medium', leetcode.medium, '#facc15'], ['Hard', leetcode.hard, '#f87171']].map(([d, v, c]) => (
                  <div key={d}>
                    <div style={{ lineHeight: 1 }}><Counter value={v || 0} fontSize={22} fontWeight={600} color={c} /></div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>{d}</div>
                  </div>
                ))}
              </div>
              {leetcode.ranking > 0 && (
                <div style={{ marginLeft: 'auto', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
                  Global rank <strong style={{ color: 'var(--text-primary)' }}>#{leetcode.ranking.toLocaleString()}</strong>
                </div>
              )}
            </div>
          </Section>
        )}

        {codeforces && (
          <Section title="Codeforces">
            <div style={{ display: 'flex', gap: '2.5rem', alignItems: 'baseline' }}>
              <div>
                <div style={{ lineHeight: 1 }}><Counter value={codeforces.rating || 0} fontSize={26} fontWeight={600} color={cfColor(codeforces.rank)} /></div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.25rem', textTransform: 'capitalize' }}>{codeforces.rank}</div>
              </div>
              <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', display: 'inline-flex', alignItems: 'baseline', gap: '0.4rem' }}>
                Peak rating <Counter value={codeforces.maxRating || 0} fontSize={15} fontWeight={600} color="#fafafa" />
              </div>
            </div>
          </Section>
        )}

        {github?.topLanguages?.length > 0 && (
          <Section title="Primary languages">
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {github.topLanguages.map(lang => (
                <span key={lang} className="badge" style={{ gap: '0.4rem' }}>
                  <span style={{ width: 8, height: 8, borderRadius: '2px', background: langColor(lang), flexShrink: 0 }} />
                  {lang}
                </span>
              ))}
            </div>
          </Section>
        )}

        {wakatime?.totalSeconds > 0 && (
          <Section title="WakaTime (past 7 days)">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {wakatime.languages?.slice(0, 6).map(lang => (
                <div key={lang.name}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: '0.25rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{lang.name}</span>
                    <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                      {lang.percent}% ({Math.round(lang.total_seconds / 3600)}h)
                    </span>
                  </div>
                  <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px' }}>
                    <div style={{ width: `${lang.percent}%`, height: '100%', background: 'var(--accent)', borderRadius: '2px' }} />
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {stackoverflow?.reputation > 0 && (
          <Section title="Stack Overflow">
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
              <div>
                <div style={{ lineHeight: 1 }}><Counter value={stackoverflow.reputation || 0} fontSize={26} fontWeight={600} color="#fb923c" /></div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Reputation</div>
              </div>
              <div style={{ display: 'flex', gap: '1rem', fontSize: '0.85rem' }}>
                {stackoverflow.badges.gold > 0 && <span style={{ color: '#eab308', fontWeight: 600 }}>{stackoverflow.badges.gold} gold</span>}
                {stackoverflow.badges.silver > 0 && <span style={{ color: '#a1a1aa', fontWeight: 600 }}>{stackoverflow.badges.silver} silver</span>}
                {stackoverflow.badges.bronze > 0 && <span style={{ color: '#d97706', fontWeight: 600 }}>{stackoverflow.badges.bronze} bronze</span>}
              </div>
            </div>
            {stackoverflow.topAnswers?.length > 0 && (
              <AnimatedList
                items={stackoverflow.topAnswers.map((ans, i) => ({ ...ans, id: `${ans.link}-${i}` }))}
                animation="fade"
                theme="dark"
                width="100%"
                maxHeight={300}
                frame
                showGradients={false}
                accentColor="#3b82f6"
                onItemSelect={(ans) => ans?.link && window.open(ans.link, '_blank', 'noopener,noreferrer')}
                renderItem={(ans) => (
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', fontSize: '0.84rem', gap: '1rem' }}>
                    <span style={{ color: 'var(--text-secondary)' }}>{ans.title}</span>
                    <span style={{ color: 'var(--success)', fontWeight: 600, fontFamily: 'var(--font-mono)', flexShrink: 0 }}>+{ans.score}</span>
                  </div>
                )}
              />
            )}
          </Section>
        )}

        {(packages?.npm?.length > 0 || packages?.pypi?.length > 0) && (
          <Section title="Open source packages">
            <AnimatedList
              items={[
                ...(packages.npm || []).map((p) => ({ ...p, platform: 'npm', id: `npm-${p.name}` })),
                ...(packages.pypi || []).map((p) => ({ ...p, platform: 'pypi', id: `pypi-${p.name}` })),
              ]}
              animation="slide"
              theme="dark"
              width="100%"
              maxHeight={320}
              frame
              showGradients={false}
              accentColor="#3b82f6"
              renderItem={(pkg) => (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                    <span className="badge">{pkg.platform}</span>
                    <span style={{ fontSize: '0.88rem', fontWeight: 500 }}>{pkg.name}</span>
                  </div>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                    {pkg.weeklyDownloads.toLocaleString()} / week
                  </span>
                </div>
              )}
            />
          </Section>
        )}
      </div>
    </div>
  );
}
