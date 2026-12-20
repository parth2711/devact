import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ActivityHistory from './ActivityHistory';
import RubberSegment from './reactbits/RubberSegment';
import Counter from './reactbits/Counter';
import BorderGlow from './reactbits/BorderGlow';
import SplitText from './reactbits/SplitText';
import '../pages/DashboardExperience.css';

const REPORTS = [
  { key: 'github', label: 'GitHub', title: 'Repository activity', account: 'githubUsername', metrics: [['repos', 'Public repositories'], ['totalStars', 'Stars earned'], ['followers', 'Followers']], route: '/github', action: 'Open GitHub tracker' },
  { key: 'leetcode', label: 'LeetCode', title: 'Problem solving', account: 'leetcodeUsername', metrics: [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']], route: '/practice', action: 'Open practice review' },
  { key: 'codeforces', label: 'Codeforces', title: 'Contest performance', account: 'codeforcesHandle', metrics: [['rating', 'Current rating'], ['maxRating', 'Peak rating'], ['rank', 'Rank']], route: '/cp', action: 'Open CP tracker' },
  { key: 'wakatime', label: 'WakaTime', title: 'Time spent coding', account: 'wakatimeConfiguredAt' },
  { key: 'stackoverflow', label: 'Stack Overflow', title: 'Community contributions', account: 'stackoverflowId' },
  { key: 'npm', label: 'npm', title: 'npm package downloads', account: 'npmPackages' },
  { key: 'pypi', label: 'PyPI', title: 'PyPI package downloads', account: 'pypiPackages' },
];

const formatHours = (seconds) => (seconds / 3600).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' h';

function reportData(data, key) {
  return key === 'npm' || key === 'pypi' ? data?.packages?.[key] : data?.[key];
}

function ReportBody({ report, stats, snapshots, githubActivity, preview }) {
  if (preview) {
    return (
      <p className="report-empty-notice">
        Connect your {report.label} account in Profile settings to synchronize metrics and view historical trend charts here.
      </p>
    );
  }
  if (!stats || (Array.isArray(stats) && !stats.length)) {
    return <p className="report-empty-notice">No synced data available yet. Trigger a sync to populate this report.</p>;
  }
  if (report.metrics) {
    return (
      <>
        <dl className="report-metrics-row">
          {report.metrics.map(([key, label]) => (
            <div key={key} className="report-metric-item">
              <dt>{label}</dt>
              <dd>
                {typeof stats[key] === 'number'
                  ? <Counter value={stats[key]} fontSize={26} fontWeight={600} color="#fafafa" />
                  : (stats[key]?.toLocaleString() ?? 'N/A')}
              </dd>
            </div>
          ))}
        </dl>
        {stats.topLanguages?.length > 0 && (
          <div className="report-tags" aria-label="Top languages">
            {stats.topLanguages.map((lang) => (
              <span key={lang}>{lang}</span>
            ))}
          </div>
        )}
        <ActivityHistory
          platform={report.key}
          snapshots={snapshots}
          githubActivity={report.key === 'github' ? githubActivity : null}
          fallbackValue={
            report.key === 'github'
              ? stats.totalStars
              : report.key === 'codeforces'
              ? stats.rating
              : report.key === 'leetcode'
              ? stats.totalSolved
              : null
          }
        />
      </>
    );
  }
  if (report.key === 'wakatime') {
    return (
      <>
        <dl className="report-metrics-row">
          <div className="report-metric-item">
            <dt>Weekly coding time</dt>
            <dd>{formatHours(stats.totalSeconds)}</dd>
          </div>
        </dl>
        {stats.languages?.length > 0 && (
          <ul className="report-list">
            {stats.languages.map((lang) => (
              <li key={lang.name}>
                <span>{lang.name}</span>
                <strong>{formatHours(lang.total_seconds)}</strong>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }
  if (report.key === 'stackoverflow') {
    return (
      <>
        <dl className="report-metrics-row">
          <div className="report-metric-item">
            <dt>Reputation</dt>
            <dd>{stats.reputation?.toLocaleString() ?? 0}</dd>
          </div>
          {Object.entries(stats.badges ?? {}).map(([key, value]) => (
            <div key={key} className="report-metric-item">
              <dt>{key} badges</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {stats.topAnswers?.length > 0 && (
          <ul className="report-list">
            {stats.topAnswers.map((answer) => (
              <li key={answer.link}>
                <a href={answer.link} target="_blank" rel="noreferrer">{answer.title}</a>
                <strong>+{answer.score}</strong>
              </li>
            ))}
          </ul>
        )}
      </>
    );
  }
  return (
    <ul className="report-list" aria-label="Weekly downloads">
      {stats.map((pkg) => (
        <li key={pkg.name}>
          <span>{pkg.name}</span>
          <strong>{pkg.weeklyDownloads?.toLocaleString() ?? 0} downloads/week</strong>
        </li>
      ))}
    </ul>
  );
}

export default function WorkspaceScene({ data, user, snapshots, preview, name, children }) {
  const chapters = useMemo(() => {
    if (preview) return REPORTS.slice(0, 3);
    return REPORTS.filter((report) => {
      const setting = user?.[report.account];
      const stats = reportData(data, report.key);
      return Boolean((Array.isArray(setting) ? setting.length : setting) || (Array.isArray(stats) ? stats.length : stats));
    });
  }, [data, user, preview]);

  const [selectedKey, setSelectedKey] = useState(null);
  const activeReport = chapters.find((c) => c.key === selectedKey) || chapters[0];

  const workspaceTitle = preview ? 'Workspace preview' : name ? `${name}'s workspace` : 'Workspace';
  const chapterOptions = chapters.map((report) => ({ value: report.key, label: report.label }));

  return (
    <>
      <div data-cube-slot>
        <header className="workspace-header" data-cube-plane>
          <div>
            <SplitText
              text={workspaceTitle}
              tag="h1"
              trigger="load"
              splitType="words"
              duration={0.4}
              delay={18}
              from={{ opacity: 0.15, y: 12 }}
              textAlign="left"
              mask
            />
            <p className="workspace-header-meta">
              {preview
                ? 'Overview of platform modules available once your developer handles are linked.'
                : 'Synced platform reports and daily engineering progress.'}
            </p>
          </div>
          {children}
        </header>
      </div>

      {chapters.length > 0 && activeReport && (
        <div data-cube-slot>
          <section className="reports-shell" data-cube-plane aria-label="Platform reports">
          <div style={{ marginBottom: '1rem', overflowX: 'auto' }}>
            <RubberSegment
          items={chapterOptions}
          value={activeReport.key}
          onChange={setSelectedKey}
          size="md"
          equalSlots={false}
          ariaLabel="Connected platforms"
        />
      </div>

      <BorderGlow borderRadius={10} glowIntensity={0.38} fillOpacity={0.1} backgroundColor="rgba(15, 16, 21, 0.84)">
            <div className="report-panel" role="tabpanel" style={{ border: 'none', background: 'transparent' }}>
              <div className="report-panel-header">
                <h2>{activeReport.title}</h2>
                {!preview && activeReport.route && (
                  <Link to={activeReport.route}>{activeReport.action}</Link>
                )}
                {preview && (
                  <Link to="/register">Create workspace</Link>
                )}
              </div>
              <ReportBody
                report={activeReport}
                stats={reportData(data, activeReport.key)}
                snapshots={snapshots}
                githubActivity={data?.githubActivity}
                preview={preview}
              />
            </div>
          </BorderGlow>
          </section>
        </div>
      )}
    </>
  );
}
