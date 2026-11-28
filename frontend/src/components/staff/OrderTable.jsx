// Orders list. On small screens each row becomes a card (see .data-table in staff.css).

import StatusBadge from '../common/StatusBadge.jsx';
import { NEXT_STATUS, STATUS_INFO } from '../../utils/orderStatus.js';
import { formatMoney, formatDateTime, pluralise } from '../../utils/format.js';

export default function OrderTable({ orders, onOpen, onAdvance, busyId }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th scope="col">Order</th>
            <th scope="col">Placed</th>
            <th scope="col">Customer</th>
            <th scope="col">Items</th>
            <th scope="col" className="num">Total</th>
            <th scope="col">Status</th>
            <th scope="col"><span className="visually-hidden">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => {
            const next = NEXT_STATUS[order.status];
            return (
              <tr key={order.id}>
                <td data-label="Order">
                  <button type="button" className="link-btn mono" onClick={() => onOpen(order)}>{order.orderNumber}</button>
                </td>
                <td data-label="Placed">{formatDateTime(order.createdAt)}</td>
                <td data-label="Customer">
                  <span className="cell-strong">{order.customerName}</span>
                  <span className="cell-sub">{order.orderType}</span>
                </td>
                <td data-label="Items">
                  <span className="cell-strong">{pluralise(order.itemCount, 'item')}</span>
                  <span className="cell-sub cell-truncate">{order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</span>
                </td>
                <td data-label="Total" className="num cell-strong">{formatMoney(order.total)}</td>
                <td data-label="Status"><StatusBadge status={order.status} /></td>
                <td className="cell-actions">
                  <button type="button" className="btn btn--ghost btn--sm" onClick={() => onOpen(order)}>Details</button>
                  {next && (
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={() => onAdvance(order, next)}
                      disabled={busyId === order.id}
                      aria-label={`${STATUS_INFO[order.status].action} for ${order.orderNumber}`}
                    >
                      {busyId === order.id ? 'Saving...' : STATUS_INFO[order.status].action}
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
