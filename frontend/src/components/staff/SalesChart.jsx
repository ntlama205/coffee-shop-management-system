// Daily revenue bar chart, drawn with plain HTML/CSS (no chart library needed).
// Each bar's height is its revenue as a percentage of the best day.

import { formatMoney, formatShortDate } from '../../utils/format.js';

export default function SalesChart({ trend, selectedDate }) {
  const max = Math.max(...trend.map((day) => day.revenue), 1);
  const total = trend.reduce((sum, day) => sum + day.revenue, 0);

  return (
    <figure className="chart">
      <div className="chart__bars" role="list">
        {trend.map((day) => {
          const height = Math.max((day.revenue / max) * 100, day.revenue > 0 ? 4 : 1.5);
          const label = `${formatShortDate(day.date)}: ${formatMoney(day.revenue)} from ${day.orders} order${day.orders === 1 ? '' : 's'}`;
          return (
            <div key={day.date} className={`chart__col ${day.date === selectedDate ? 'is-selected' : ''}`} role="listitem" aria-label={label} title={label}>
              <span className="chart__value">{day.revenue > 0 ? formatMoney(day.revenue).replace(/\.00$/, '') : ''}</span>
              <div className="chart__track">
                <div className="chart__bar" style={{ height: `${height}%` }} />
              </div>
              <span className="chart__label">{new Date(`${day.date}T12:00:00`).toLocaleDateString([], { weekday: 'short' })}</span>
              <span className="chart__sublabel">{day.orders}</span>
            </div>
          );
        })}
      </div>
      <figcaption className="chart__caption">
        {formatMoney(total)} revenue over {trend.length} days · numbers under each bar are orders
      </figcaption>
    </figure>
  );
}
