// Shown after an order is placed. It always re-reads the order from the API,
// so the status shown is the real one stored in the database.

import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useFetch } from '../hooks/useFetch.js';
import { orderService } from '../services/orderService.js';
import OrderProgress from '../components/common/OrderProgress.jsx';
import OrderSummary from '../components/customer/OrderSummary.jsx';
import { ErrorState, LoadingState } from '../components/common/StateViews.jsx';
import { formatDateTime } from '../utils/format.js';

export default function OrderConfirmationPage() {
  const { id } = useParams();
  const [copied, setCopied] = useState(false);
  const { data: order, loading, error, reload } = useFetch((signal) => orderService.getById(id, signal), [id]);

  if (loading) return <div className="page container"><LoadingState message="Loading your order..." /></div>;
  if (error) {
    return (
      <div className="page container">
        <ErrorState title={error.status === 404 ? 'Order not found' : 'Unable to load your order'} error={error} onRetry={error.status === 404 ? undefined : reload} />
      </div>
    );
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard not allowed - the number is still visible to write down.
    }
  };

  return (
    <div className="page container confirmation">
      <div className="confirmation__hero card">
        <span className="confirmation__check" aria-hidden="true">✓</span>
        <h1 className="page-title">Thank you, {order.customerName}!</h1>
        <p className="muted">Your order was placed successfully on {formatDateTime(order.createdAt)}.</p>

        <div className="order-number">
          <span className="order-number__label">Your order number</span>
          <span className="order-number__value mono">{order.orderNumber}</span>
          <button type="button" className="btn btn--ghost btn--sm" onClick={copy}>{copied ? 'Copied!' : 'Copy'}</button>
        </div>
        <p className="muted">Show this number at the counter when you collect your {order.orderType === 'Dine-in' ? 'order' : 'takeaway'}.</p>

        <OrderProgress order={order} />

        <div className="confirmation__actions">
          <Link to={`/track/${order.orderNumber}`} className="btn btn--primary">Track live status</Link>
          <Link to="/menu" className="btn btn--ghost">Order something else</Link>
        </div>
      </div>

      <OrderSummary title="What you ordered" lines={order.items} itemCount={order.itemCount} subtotal={order.subtotal} total={order.total} note="Pay at the counter when you collect." />
    </div>
  );
}
