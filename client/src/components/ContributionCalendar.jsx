import { useState } from 'react';
import '../pages/TrackerWorkspace.css';

const colors = ['#18181b', '#1e3a5f', '#1d4ed8', '#3b82f6', '#60a5fa'];
const level = count => count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
const month = new Intl.DateTimeFormat(undefined, { month: 'short', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });

export default function ContributionCalendar({ data }) {
  const days = (data.weeks ?? []).flatMap(week => week.contributionDays);
  const [date, setDate] = useState('');
  const chosen = days.find(day => day.date === date) ?? days.at(-1);
  if (!chosen) return null;
  const selectWithKeys = (event, index) => {
    const positions = { ArrowUp: index - 1, ArrowDown: index + 1, ArrowLeft: index - 7, ArrowRight: index + 7, Home: 0, End: days.length - 1 };
    if (!(event.key in positions)) return;
    event.preventDefault();
    const position = Math.max(0, Math.min(positions[event.key], days.length - 1));
    event.currentTarget.closest('.contrib-scroll').querySelectorAll('button')[position].focus();
  };
  return (
    <section className="history-panel contribution-calendar" style={{ margin: 0, border: 'none', background: 'transparent' }}>
      <div className="history-tools">
        <h2>Contribution calendar</h2>
        <span>{data.totalContributions.toLocaleString()} contributions in the last year</span>
      </div>
      <div className="contrib-scroll" role="group" aria-label="GitHub contributions by date. Use arrow keys to change days.">
        {data.weeks.map((week, wi) => {
          const first = week.contributionDays[0];
          if (!first) return null;
          const nextMonth = week.contributionDays.find(day => day.date.endsWith('-01'));
          return (
            <div className="contrib-week" key={first.date}>
              <small>{wi === 0 || nextMonth ? month.format(new Date(nextMonth?.date ?? first.date)) : ''}</small>
              {week.contributionDays.map(day => (
                <button
                  type="button"
                  key={day.date}
                  aria-label={fullDate.format(new Date(day.date)) + ', ' + day.contributionCount + ' contributions'}
                  aria-pressed={day.date === chosen.date}
                  tabIndex={day.date === chosen.date ? 0 : -1}
                  style={{ backgroundColor: colors[level(day.contributionCount)], gridRow: new Date(day.date).getUTCDay() + 2 }}
                  onMouseEnter={() => setDate(day.date)}
                  onFocus={() => setDate(day.date)}
                  onClick={() => setDate(day.date)}
                  onKeyDown={event => selectWithKeys(event, days.indexOf(day))}
                />
              ))}
            </div>
          );
        })}
      </div>
      <p className="contrib-readout" aria-live="polite">
        {fullDate.format(new Date(chosen.date))}: <strong>{chosen.contributionCount} {chosen.contributionCount === 1 ? 'contribution' : 'contributions'}</strong>
      </p>
    </section>
  );
}
