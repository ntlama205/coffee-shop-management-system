// The cart. When it opens it reloads the live menu, so prices are up to date and
// anything that was removed or became unavailable is flagged before checkout.

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useCartCheck } from '../hooks/useCartCheck.js';
import QuantityControl from '../components/common/QuantityControl.jsx';
import ProductArt from '../components/common/ProductArt.jsx';
import OrderSummary from '../components/customer/OrderSummary.jsx';
import ConfirmDialog from '../components/common/ConfirmDialog.jsx';
import { EmptyState, LoadingState } from '../components/common/StateViews.jsx';
import { formatMoney } from '../utils/format.js';

export default function CartPage() {
  const { items, itemCount, subtotal, total, setQuantity, removeItem, clearCart } = useCart();
  const { problems, checking, checkError } = useCartCheck(items);
  const [confirmClear, setConfirmClear] = useState(false);
  const navigate = useNavigate();

  const hasProblems = Object.keys(problems).length > 0;

  if (items.length === 0) {
    return (
      <div className="page container">
        <EmptyState
          icon="🛍️"
          title="Your cart is empty"
          action={<Link to="/menu" className="btn btn--primary">Browse the menu</Link>}
        >
          Add a coffee, a tea or something sweet to get started.
        </EmptyState>
      </div>
    );
  }

  return (
    <div className="page container">
      <h1 className="page-title">Your cart</h1>

      <div className="two-column">
        <section aria-label="Items in your cart">
          {checking && <LoadingState compact message="Checking prices and availability..." />}
          {checkError && <p className="notice notice--warning">We could not check the latest prices. Your order total will be confirmed by the shop.</p>}

          <ul className="cart-list">
            {items.map((line) => (
              <li key={line.menuItemId} className={`cart-line ${problems[line.menuItemId] ? 'has-problem' : ''}`}>
                <ProductArt item={line} className="cart-line__art" />
                <div className="cart-line__info">
                  <h2 className="cart-line__name">{line.name}</h2>
                  <p className="cart-line__price">{formatMoney(line.price)} each</p>
                  {problems[line.menuItemId] && <p className="cart-line__problem" role="alert">{problems[line.menuItemId]}</p>}
                </div>
                <QuantityControl value={line.quantity} onChange={(q) => setQuantity(line.menuItemId, q)} label={line.name} />
                <span className="cart-line__total">{formatMoney(line.price * line.quantity)}</span>
                <button type="button" className="icon-btn icon-btn--danger" onClick={() => removeItem(line.menuItemId)} aria-label={`Remove ${line.name} from cart`}>
                  <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </button>
              </li>
            ))}
          </ul>

          <div className="cart-actions">
            <Link to="/menu" className="btn btn--ghost">← Continue shopping</Link>
            <button type="button" className="btn btn--danger-ghost" onClick={() => setConfirmClear(true)}>Clear cart</button>
          </div>
        </section>

        <OrderSummary itemCount={itemCount} subtotal={subtotal} total={total} note="The final total is calculated by the shop when you place your order.">
          <button type="button" className="btn btn--primary btn--block btn--lg" disabled={hasProblems || checking} onClick={() => navigate('/checkout')}>
            Go to checkout
          </button>
          {hasProblems && <p className="field__error">Remove unavailable items to continue.</p>}
        </OrderSummary>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Clear your cart?"
        message="This removes every item from your cart."
        confirmLabel="Clear cart"
        danger
        onConfirm={() => { clearCart(); setConfirmClear(false); }}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
