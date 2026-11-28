// Staff dashboard. Every number comes from GET /api/stats/summary, which the
// backend calculates from the orders and menu items stored in Redis.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../hooks/useFetch.js';
import { useInterval } from '../../hooks/useInterval.js';
import { statsService } from '../../services/statsService.js';
import { orderService } from '../../services/orderService.js';
import StatCard from '../../components/staff/StatCard.jsx';
import SalesChart from '../../components/staff/SalesChart.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { ErrorState, LoadingState } from '../../components/common/StateViews.jsx';
import { ORDER_STATUSES } from '../../utils/orderStatus.js';
import { formatMoney, formatShortDate, timeAgo } from '../../utils/format.js';

export default function DashboardPage() {
  const [date, setDate] = useState(''); // '' = today (the backend decides what today is)

  const { data, loading, error, reload } = useFetch(async (signal) => {
    const summary = await statsService.getSummary(date, signal);
    const orders = await orderService.getAll({ date: summary.date }, signal);
    return { summary, latest: orders.slice(0, 6) };
  }, [date]);

  useInterval(() => reload({ quiet: true }), 30000);

  if (loading && !data) return <LoadingState message="Loading dashboard..." />;
  if (error && !data) return <ErrorState title="Unable to load the dashboard" error={error} onRetry={reload} />;

  const { summary, latest } = data;
  const { day, menu, period } = summary;
  const isToday = !date;
  const dayLabel = isToday ? 'Today' : formatShortDate(summary.date);

  return (
    <div className="staff-page">
      <header className="staff-page__header">
        <div>
          <h1 className="staff-page__title">Dashboard</h1>
          <p className="muted">{isToday ? `Today, ${formatShortDate(summary.date)}` : `Daily summary for ${formatShortDate(summary.date)}`}</p>
        </div>
        <div className="toolbar">
          <label htmlFor="dashboard-date" className="visually-hidden">Choose a day</label>
          <input id="dashboard-date" type="date" className="input input--sm" value={date || summary.date} max={isToday ? summary.date : undefined} onChange={(event) => setDate(event.target.value)} />
          {!isToday && <button type="button" className="btn btn--ghost btn--sm" onClick={() => setDate('')}>Today</button>}
          <button type="button" className="btn btn--secondary btn--sm" onClick={() => reload()}>Refresh</button>
        </div>
      </header>

      <section className="stat-grid" aria-label={`${dayLabel}'s figures`}>
        <StatCard label={`${dayLabel}'s orders`} value={day.orders} hint={`${day.itemsSold} items sold`} tone="primary" />
        <StatCard label={`${dayLabel}'s revenue`} value={formatMoney(day.revenue)} hint={`Average order ${formatMoney(day.averageOrderValue)}`} tone="primary" />
        <StatCard label="Menu items" value={menu.total} hint={`${menu.available} available · ${menu.unavailable} unavailable`} />
        <StatCard label="Best-selling category" value={period.bestCategory?.category || '—'} hint={period.bestCategory ? `${period.bestCategory.quantity} sold in ${period.days} days` : 'No sales yet'} />
      </section>

      <section className="status-strip" aria-label="Orders by status">
        {ORDER_STATUSES.map((status) => (
          <Link key={status} to={`/staff/orders?status=${status}&date=${summary.date}`} className={`status-tile status-tile--${status.toLowerCase()}`}>
            <span className="status-tile__count">{day.byStatus[status]}</span>
            <span className="status-tile__label">{status}</span>
          </Link>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card__header">
            <h2 className="card__title">Revenue, last {summary.trend.length} days</h2>
          </div>
          <SalesChart trend={summary.trend} selectedDate={summary.date} />
        </section>

        <section className="card">
          <div className="card__header">
            <h2 className="card__title">Popular items</h2>
            <span className="muted">Last {period.days} days</span>
          </div>
          {period.popularItems.length === 0 ? (
            <p className="muted">No orders in this period yet.</p>
          ) : (
            <ol className="rank-list">
              {period.popularItems.map((item, index) => (
                <li key={item.menuItemId}>
                  <span className="rank-list__pos">{index + 1}</span>
                  <span className="rank-list__name">{item.name}</span>
                  <span className="rank-list__qty">{item.quantity} sold</span>
                  <span className="rank-list__rev">{formatMoney(item.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="card dashboard-grid__wide">
          <div className="card__header">
            <h2 className="card__title">Latest orders · {dayLabel}</h2>
            <Link to="/staff/orders" className="btn btn--ghost btn--sm">All orders →</Link>
          </div>
          {latest.length === 0 ? (
            <p className="muted">No orders for this day yet.</p>
          ) : (
            <ul className="latest-list">
              {latest.map((order) => (
                <li key={order.id}>
                  <Link to={`/staff/orders?open=${order.id}`} className="mono">{order.orderNumber}</Link>
                  <span>{order.customerName}</span>
                  <span className="muted">{timeAgo(order.createdAt)}</span>
                  <span className="cell-strong">{formatMoney(order.total)}</span>
                  <StatusBadge status={order.status} size="sm" />
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
