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

export default function ActivityHistory({ snapshots, platform, fallbackValue }) {
  const [days, setDays] = useState(30);
  const metric = METRICS.find((item) => item.platform === platform);
  if (!metric) return null;

  const hasSnapshots = snapshots.some((day) => Number.isFinite(day[platform]?.[metric.key]));
  if (!hasSnapshots && !Number.isFinite(fallbackValue)) return null;

  const cutoff = new Date();
  cutoff.setUTCHours(0, 0, 0, 0);
  cutoff.setUTCDate(cutoff.getUTCDate() - days + 1);

  const snapshotPoints = snapshots
    .filter((day) => new Date(day.date) >= cutoff && Number.isFinite(day[metric.platform]?.[metric.key]))
    .map((day) => ({
      label: formatDate(day.date),
      value: day[metric.platform][metric.key],
    }));

  const points =
    snapshotPoints.length > 0
      ? snapshotPoints
      : [{ label: 'Current', value: fallbackValue }];

  return (
    <div className="history-panel" style={{ border: 'none', padding: 0, background: 'transparent', marginBottom: 0 }}>
      <div className="history-tools" style={{ marginBottom: '1rem' }}>
        <h3>{metric.label} history</h3>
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
          key={`${platform}-${days}-${points.length}`}
          data={points}
          label={`${metric.label} (${days}d)`}
          unit={metric.unit}
          color="#3b82f6"
          width="100%"
          height={128}
          rounded
          showGrid
          showDelta
          showRange
        />
      ) : (
        <p className="tracker-empty">No snapshots recorded in this period.</p>
      )}
    </div>
  );
}
