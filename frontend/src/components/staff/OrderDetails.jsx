// Full order information for staff, shown in a side drawer.

import StatusBadge from '../common/StatusBadge.jsx';
import { ORDER_STATUSES, NEXT_STATUS, STATUS_INFO } from '../../utils/orderStatus.js';
import { formatMoney, formatDateTime } from '../../utils/format.js';

export default function OrderDetails({ order, onAdvance, busy }) {
  const next = NEXT_STATUS[order.status];
  const history = Object.fromEntries(order.statusHistory.map((step) => [step.status, step]));

  return (
    <div className="order-details">
      <div className="order-details__top">
        <StatusBadge status={order.status} size="lg" />
        <span className="muted">Placed {formatDateTime(order.createdAt)}</span>
      </div>

      <section className="detail-section">
        <h3 className="detail-section__title">Customer</h3>
        <dl className="detail-list">
          <div><dt>Name</dt><dd>{order.customerName}</dd></div>
          <div><dt>Contact</dt><dd><a href={order.customerContact.includes('@') ? `mailto:${order.customerContact}` : `tel:${order.customerContact.replace(/[^+\d]/g, '')}`}>{order.customerContact}</a></dd></div>
          <div><dt>Order type</dt><dd>{order.orderType}</dd></div>
          {order.notes && <div><dt>Notes</dt><dd className="detail-note">{order.notes}</dd></div>}
        </dl>
      </section>

      <section className="detail-section">
        <h3 className="detail-section__title">Items</h3>
        <table className="mini-table">
          <thead><tr><th scope="col">Item</th><th scope="col" className="num">Qty</th><th scope="col" className="num">Price</th><th scope="col" className="num">Line total</th></tr></thead>
          <tbody>
            {order.items.map((line) => (
              <tr key={line.menuItemId}>
                <td>{line.name}</td>
                <td className="num">{line.quantity}</td>
                <td className="num">{formatMoney(line.unitPrice)}</td>
                <td className="num">{formatMoney(line.lineTotal)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr><th scope="row" colSpan={3}>Total</th><td className="num cell-strong">{formatMoney(order.total)}</td></tr>
          </tfoot>
        </table>
      </section>

      <section className="detail-section">
        <h3 className="detail-section__title">Status history</h3>
        <ol className="timeline">
          {ORDER_STATUSES.map((status) => (
            <li key={status} className={`timeline__item ${history[status] ? 'is-done' : ''}`}>
              <span className="timeline__dot" aria-hidden="true" />
              <span className="timeline__status">{status}</span>
              <span className="timeline__meta">
                {history[status] ? `${formatDateTime(history[status].at)} · ${history[status].by}` : 'Not yet'}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {next ? (
        <button type="button" className="btn btn--primary btn--block btn--lg" onClick={() => onAdvance(order, next)} disabled={busy}>
          {busy ? 'Saving...' : `${STATUS_INFO[order.status].action} → ${next}`}
        </button>
      ) : (
        <p className="detail-done">This order is complete.</p>
      )}
    </div>
  );
}
