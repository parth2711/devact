import { useId, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import RubberSegment from './reactbits/RubberSegment';
import Counter from './reactbits/Counter';

const METRICS = [
  { label: 'GitHub stars', unit: 'stars', platform: 'github', key: 'stars' },
  { label: 'Codeforces rating', unit: 'rating', platform: 'codeforces', key: 'rating' },
  { label: 'LeetCode solves', unit: 'problems solved', platform: 'leetcode', key: 'totalSolved' },
];

const dateLabel = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' });
const formatDate = (date) => dateLabel.format(new Date(date));

export default function ActivityHistory({ snapshots, platform }) {
  const [days, setDays] = useState(30);
  const gradientId = useId();
  const metric = METRICS.find(item => item.platform === platform);
  if (!metric || !snapshots.some(day => Number.isFinite(day[platform]?.[metric.key]))) return null;

  const cutoff = new Date();
  cutoff.setUTCHours(0, 0, 0, 0);
  cutoff.setUTCDate(cutoff.getUTCDate() - days + 1);
  const points = snapshots
    .filter(day => new Date(day.date) >= cutoff && Number.isFinite(day[metric.platform]?.[metric.key]))
    .map(day => ({ date: day.date, value: day[metric.platform][metric.key] }));
  const first = points[0];
  const latest = points.at(-1);
  const change = points.length > 1 ? latest.value - first.value : null;

  return (
    <div className="history-panel">
      <div className="history-tools">
        <h3>{metric.label} history</h3>
        <RubberSegment
          ariaLabel="History period"
          value={days}
          onChange={setDays}
          size="sm"
          items={[7, 14, 30].map(key => ({ value: key, label: `${key} days` }))}
        />
      </div>
      <div className="history-layout">
        <div className="history-readout">
          <div className="history-total" aria-live="polite">
            {latest ? <Counter value={latest.value} fontSize={30} fontWeight={600} color="#fafafa" /> : 'N/A'}
          </div>
          <p className="history-unit">{metric.unit}</p>
          {change !== null && (
            <p className="history-change">
              <b>{change > 0 ? '+' : ''}{change}</b> since {formatDate(first.date)}
            </p>
          )}
        </div>
        <div className="history-chart">
          {points.length ? (
            <ResponsiveContainer width="100%" height={184}>
              <AreaChart data={points} margin={{ top: 12, right: 16, left: 0, bottom: 0 }} accessibilityLayer>
                <defs>
                  <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.22} />
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.07)" strokeDasharray="3 5" />
                <XAxis dataKey="date" tickFormatter={formatDate} minTickGap={36} tickLine={false} axisLine={false} tick={{ fill: '#71717a', fontSize: 11 }} />
                <YAxis width={42} allowDecimals={false} domain={['auto', 'auto']} tickLine={false} axisLine={false} tick={{ fill: '#71717a', fontSize: 11 }} />
                <Tooltip labelFormatter={formatDate} contentStyle={{ background: '#18181b', border: '1px solid rgba(255,255,255,0.14)', borderRadius: 6 }} />
                <Area dataKey="value" name={metric.label} type="linear" stroke="#3b82f6" strokeWidth={2} fill={'url(#' + gradientId + ')'} dot={points.length === 1} activeDot={{ r: 4 }} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <p className="tracker-empty">No snapshots recorded in this period.</p>
          )}
        </div>
      </div>
    </div>
  );
}
