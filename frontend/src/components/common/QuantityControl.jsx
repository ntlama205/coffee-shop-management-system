import { MAX_QUANTITY } from '../../context/cartReducer.js'
export default function QuantityControl({ value, onChange, label, size = 'md' }) {
  return (
    <div className={`qty qty--${size}`} role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className="qty__btn" onClick={() => onChange(value - 1)} aria-label={`Decrease quantity of ${label}`}>
        −
      </button>
      <span className="qty__value" aria-live="polite">{value}</span>
      <button
        type="button"
        className="qty__btn"
        onClick={() => onChange(value + 1)}
        disabled={value >= MAX_QUANTITY}
        aria-label={`Increase quantity of ${label}`}
      >
        +
      </button>
    </div>
  );
}
