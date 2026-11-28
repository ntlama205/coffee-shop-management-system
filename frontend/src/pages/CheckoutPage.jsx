import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { orderService } from '../services/orderService.js';
import OrderSummary from '../components/customer/OrderSummary.jsx';
import { useCartCheck } from '../hooks/useCartCheck.js';
import { recentOrdersStorage } from '../utils/storage.js';

function validate(values) {
  const errors = {};
  if (values.customerName.trim().length < 2) errors.customerName = 'Please enter your name (at least 2 characters)';
  const contact = values.customerContact.trim();
  const looksLikePhone = /^\+?[0-9 ()-]{7,20}$/.test(contact);
  const looksLikeEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(contact);
  if (!looksLikePhone && !looksLikeEmail) errors.customerContact = 'Enter a phone number or email address';
  if (values.notes.length > 200) errors.notes = 'Notes can be at most 200 characters';
  return errors;
}

export default function CheckoutPage() {
  const { items, itemCount, subtotal, total, clearCart } = useCart();
  const { problems, checking } = useCartCheck(items);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [values, setValues] = useState({ customerName: '', customerContact: '', orderType: 'Takeaway', notes: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (items.length === 0 && !submitting) return <Navigate to="/cart" replace />;

  const change = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setFormError('');
    const problemsFound = validate(values);
    setErrors(problemsFound);
    if (Object.keys(problemsFound).length > 0) return;

    setSubmitting(true);
    try {
      const order = await orderService.create({ ...values, items });
      recentOrdersStorage.add(order);
      clearCart();
      showToast(`Order ${order.orderNumber} placed successfully`);
      navigate(`/order-confirmation/${order.id}`, { replace: true, state: { order } });
    } catch (error) {
      setSubmitting(false);
      setErrors(error.fieldErrors ? error.fieldErrors() : {});
      setFormError(error.message || 'Unable to create the order.');
    }
  };

  const hasProblems = Object.keys(problems).length > 0;
  const field = (name) => ({
    id: `checkout-${name}`,
    value: values[name],
    onChange: change(name),
    'aria-invalid': Boolean(errors[name]),
    'aria-describedby': errors[name] ? `checkout-${name}-error` : undefined
  });

  return (
    <div className="page container">
      <h1 className="page-title">Checkout</h1>

      <div className="two-column">
        <form className="card checkout-form" onSubmit={submit} noValidate>
          <h2 className="card__title">Your details</h2>
          <p className="muted">We use these to call your name and contact you about this order only.</p>

          {formError && <div className="notice notice--error" role="alert">{formError}</div>}
          {hasProblems && (
            <div className="notice notice--warning" role="alert">
              Some items in your cart are unavailable. <Link to="/cart">Review your cart</Link>.
            </div>
          )}

          <div className="field">
            <label htmlFor="checkout-customerName" className="field__label">Name</label>
            <input className="input" autoComplete="name" maxLength={60} {...field('customerName')} />
            {errors.customerName && <p id="checkout-customerName-error" className="field__error">{errors.customerName}</p>}
          </div>

          <div className="field">
            <label htmlFor="checkout-customerContact" className="field__label">Phone number or email</label>
            <input className="input" autoComplete="tel" maxLength={80} placeholder="e.g. +266 5800 0000" {...field('customerContact')} />
            {errors.customerContact && <p id="checkout-customerContact-error" className="field__error">{errors.customerContact}</p>}
          </div>

          <fieldset className="field">
            <legend className="field__label">How would you like it?</legend>
            <div className="segmented">
              {['Takeaway', 'Dine-in'].map((type) => (
                <label key={type} className={`segmented__option ${values.orderType === type ? 'is-active' : ''}`}>
                  <input type="radio" name="orderType" value={type} checked={values.orderType === type} onChange={change('orderType')} />
                  {type}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="field">
            <label htmlFor="checkout-notes" className="field__label">Notes for the barista <span className="field__optional">(optional)</span></label>
            <textarea className="input" rows={3} maxLength={200} placeholder="e.g. oat milk, extra hot" {...field('notes')} />
            <p className="field__hint">{values.notes.length}/200</p>
            {errors.notes && <p id="checkout-notes-error" className="field__error">{errors.notes}</p>}
          </div>

          <button type="submit" className="btn btn--primary btn--block btn--lg" disabled={submitting || hasProblems || checking}>
            {submitting ? <><span className="spinner spinner--sm" aria-hidden="true" /> Processing order...</> : 'Place order'}
          </button>
        </form>

        <OrderSummary
          lines={items}
          itemCount={itemCount}
          subtotal={subtotal}
          total={total}
          note="Pay at the counter when you collect. The shop confirms the final total."
        >
          <Link to="/cart" className="btn btn--ghost btn--block">Edit cart</Link>
        </OrderSummary>
      </div>
    </div>
  );
}
