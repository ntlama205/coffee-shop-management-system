// Totals box used on the cart, checkout and confirmation pages.

import { formatMoney, pluralise } from '../../utils/format.js';

export default function OrderSummary({ lines, subtotal, total, itemCount, note, children, title = 'Order summary' }) {
  return (
    <aside className="summary card" aria-label={title}>
      <h2 className="summary__title">{title}</h2>
      {lines && (
        <ul className="summary__lines">
          {lines.map((line) => (
            <li key={line.menuItemId || line.name} className="summary__line">
              <span><span className="summary__qty">{line.quantity}×</span> {line.name}</span>
              <span>{formatMoney(line.lineTotal ?? line.price * line.quantity)}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="summary__totals">
        <div><dt>Subtotal ({pluralise(itemCount, 'item')})</dt><dd>{formatMoney(subtotal)}</dd></div>
        <div className="summary__total"><dt>Total</dt><dd>{formatMoney(total)}</dd></div>
      </dl>
      {note && <p className="summary__note">{note}</p>}
      {children}
    </aside>
  );
}
