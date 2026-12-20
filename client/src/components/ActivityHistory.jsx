import { useState } from 'react';
import RubberSegment from './reactbits/RubberSegment';
import ActivityRibbon from './reactbits/ActivityRibbon';

const METRICS = [
  { label: 'GitHub stars', unit: 'stars', platform: 'github', key: 'stars' },
  { label: 'Codeforces rating', unit: 'rating', platform: 'codeforces', key: 'rating' },
  { label: 'LeetCode solves', unit: 'problems solved', platform: 'leetcode', key: 'totalSolved' },
];

const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const formatDate = (date) => dateLabel.format(new Date(date));

export default function ActivityHistory({ snapshots, platform, fallbackValue, githubActivity }) {
  const [days, setDays] = useState(30);
  const hasDailyGithub = platform === 'github' && Array.isArray(githubActivity?.daily) && githubActivity.daily.length > 0;
  const [githubSeries, setGithubSeries] = useState('contributions');

  const metric = METRICS.find((item) => item.platform === platform);
  if (!metric) return null;

  const showingContributions = hasDailyGithub && githubSeries === 'contributions';

  const hasSnapshots = snapshots.some((day) => Number.isFinite(day[platform]?.[metric.key]));
  if (!showingContributions && !hasSnapshots && !Number.isFinite(fallbackValue)) return null;

  const cutoff = new Date();
  cutoff.setUTCHours(0, 0, 0, 0);
  cutoff.setUTCDate(cutoff.getUTCDate() - days + 1);

  let points = [];
  if (showingContributions) {
    points = githubActivity.daily
      .slice(-days)
      .map((entry) => ({
        label: formatDate(entry.date),
        value: entry.count,
      }));
  } else {
    const snapshotPoints = snapshots
      .filter((day) => new Date(day.date) >= cutoff && Number.isFinite(day[metric.platform]?.[metric.key]))
      .map((day) => ({
        label: formatDate(day.date),
        value: day[metric.platform][metric.key],
      }));

    points =
      snapshotPoints.length > 0
        ? snapshotPoints
        : [{ label: 'Current', value: fallbackValue }];
  }

  const titleLabel = showingContributions ? 'GitHub contributions' : metric.label;
  const unitLabel = showingContributions ? 'contributions' : metric.unit;
  const windowTotal = showingContributions
    ? points.reduce((sum, p) => sum + (p.value || 0), 0)
    : null;
  const windowActiveDays = showingContributions
    ? points.filter((p) => (p.value || 0) > 0).length
    : null;

  return (
    <div className="history-panel" style={{ border: 'none', padding: 0, background: 'transparent', marginBottom: 0 }}>
      <div className="history-tools" style={{ marginBottom: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
          <h3>{titleLabel} history</h3>
          {showingContributions && (
            <span className="badge">
              {windowTotal} in {days}d · {windowActiveDays} active {windowActiveDays === 1 ? 'day' : 'days'}
            </span>
          )}
          {hasDailyGithub && (
            <RubberSegment
              ariaLabel="GitHub chart metric"
              value={githubSeries}
              onChange={setGithubSeries}
              size="sm"
              items={[
                { value: 'contributions', label: 'Contributions' },
                { value: 'stars', label: 'Stars' },
              ]}
            />
          )}
        </div>
        <RubberSegment
          ariaLabel="History period"
          value={days}
          onChange={setDays}
          size="sm"
          items={[7, 14, 30].map((key) => ({ value: key, label: `${key} days` }))}
        />
      </div>

      {points.length > 0 ? (
        <ActivityRibbon
          key={`${platform}-${githubSeries}-${days}-${points.length}`}
          data={points}
          label={`${titleLabel} (${days}d)`}
          unit={unitLabel}
          color="#3b82f6"
          width="100%"
          height={128}
          rounded
          showGrid
          showDelta={!showingContributions}
          showRange
        />
      ) : (
        <p className="tracker-empty">No snapshots recorded in this period.</p>
      )}
    </div>
  );
}
