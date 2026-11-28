// Customers enter their order number and see its live status.
// The page re-checks the status every 15 seconds while it is open.

import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { useInterval } from '../hooks/useInterval.js';
import { orderService } from '../services/orderService.js';
import OrderProgress from '../components/common/OrderProgress.jsx';
import StatusBadge from '../components/common/StatusBadge.jsx';
import OrderSummary from '../components/customer/OrderSummary.jsx';
import { ErrorState, LoadingState } from '../components/common/StateViews.jsx';
import { recentOrdersStorage } from '../utils/storage.js';
import { formatMoney, formatTime, timeAgo } from '../utils/format.js';

const ORDER_NUMBER = /^CAF-\d{8}-\d{3,}$/i;

function TrackResult({ orderNumber }) {
  const [checkedAt, setCheckedAt] = useState(null);
  const { data: order, loading, error, reload } = useFetch(async (signal) => {
    const result = await orderService.track(orderNumber, signal);
    setCheckedAt(new Date());
    return result;
  }, [orderNumber]);

  // Stop polling once the order is collected.
  useInterval(() => reload({ quiet: true }), order && order.status !== 'Collected' ? 15000 : null);

  if (loading && !order) return <LoadingState message="Looking up your order..." />;
  if (error && !order) {
    return <ErrorState title={error.status === 404 ? 'Order not found' : 'Unable to check your order'} error={error} onRetry={error.status === 404 ? undefined : reload} />;
  }

  return (
    <div className="two-column">
      <section className="card track-card" aria-live="polite">
        <div className="track-card__header">
          <div>
            <span className="muted">Order</span>
            <h2 className="track-card__number mono">{order.orderNumber}</h2>
          </div>
          <StatusBadge status={order.status} size="lg" />
        </div>
        <OrderProgress order={order} />
        <p className="track-card__meta">
          {order.status !== 'Collected' ? 'Updates automatically every 15 seconds. ' : ''}
          Last checked {checkedAt ? formatTime(checkedAt.toISOString()) : '—'}.
          <button type="button" className="link-btn" onClick={() => reload({ quiet: true })}>Refresh now</button>
        </p>
      </section>
      <OrderSummary title="Order items" lines={order.items} itemCount={order.itemCount} subtotal={order.subtotal} total={order.total} />
    </div>
  );
}

export default function TrackOrderPage() {
  const { orderNumber } = useParams();
  const navigate = useNavigate();
  const [input, setInput] = useState(orderNumber || '');
  const [inputError, setInputError] = useState('');
  const recent = recentOrdersStorage.get();

  useEffect(() => { setInput(orderNumber || ''); }, [orderNumber]);

  const submit = (event) => {
    event.preventDefault();
    const value = input.trim().toUpperCase();
    if (!ORDER_NUMBER.test(value)) {
      setInputError('Order numbers look like CAF-20261108-001');
      return;
    }
    setInputError('');
    navigate(`/track/${value}`);
  };

  return (
    <div className="page container">
      <h1 className="page-title">Track your order</h1>

      <form className="track-form card" onSubmit={submit} noValidate>
        <label htmlFor="order-number" className="field__label">Order number</label>
        <div className="track-form__row">
          <input
            id="order-number"
            className="input mono"
            placeholder="CAF-20261108-001"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            aria-invalid={Boolean(inputError)}
            aria-describedby={inputError ? 'order-number-error' : undefined}
          />
          <button type="submit" className="btn btn--primary">Track</button>
        </div>
        {inputError && <p id="order-number-error" className="field__error">{inputError}</p>}

        {recent.length > 0 && (
          <div className="recent-orders">
            <span className="muted">Your recent orders on this device:</span>
            <ul>
              {recent.map((saved) => (
                <li key={saved.id}>
                  <Link to={`/track/${saved.orderNumber}`} className="mono">{saved.orderNumber}</Link>
                  <span className="muted"> · {formatMoney(saved.total)} · {timeAgo(saved.createdAt)}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </form>

      {orderNumber && ORDER_NUMBER.test(orderNumber) && <TrackResult key={orderNumber} orderNumber={orderNumber.toUpperCase()} />}
    </div>
  );
}
