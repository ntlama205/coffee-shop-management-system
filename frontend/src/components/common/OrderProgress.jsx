// The Pending -> Preparing -> Ready -> Collected stepper shown to customers.

import { ORDER_STATUSES, STATUS_INFO } from '../../utils/orderStatus.js';
import { formatTime } from '../../utils/format.js';

export default function OrderProgress({ order }) {
  const currentIndex = ORDER_STATUSES.indexOf(order.status);
  const reachedAt = Object.fromEntries((order.statusHistory || []).map((step) => [step.status, step.at]));

  return (
    <div className="progress">
      <ol className="progress__steps" aria-label="Order progress">
        {ORDER_STATUSES.map((status, index) => {
          const state = index < currentIndex ? 'done' : index === currentIndex ? 'current' : 'todo';
          return (
            <li key={status} className={`progress__step progress__step--${state}`} aria-current={state === 'current' ? 'step' : undefined}>
              <span className="progress__marker" aria-hidden="true">{state === 'done' ? '✓' : index + 1}</span>
              <span className="progress__label">{status}</span>
              <span className="progress__time">{reachedAt[status] ? formatTime(reachedAt[status]) : ' '}</span>
            </li>
          );
        })}
      </ol>
      <p className={`progress__message progress__message--${order.status.toLowerCase()}`}>
        <strong>{STATUS_INFO[order.status].label}.</strong> {STATUS_INFO[order.status].customerText}
      </p>
    </div>
  );
}
