// The three "nothing to show yet" situations, styled the same way on every page.

export function LoadingState({ message = 'Loading...', compact = false }) {
  return (
    <div className={`state ${compact ? 'state--compact' : ''}`} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p className="state__text">{message}</p>
    </div>
  );
}

export function ErrorState({ title = 'Something went wrong', error, onRetry }) {
  return (
    <div className="state state--error" role="alert">
      <span className="state__icon" aria-hidden="true">!</span>
      <h2 className="state__title">{title}</h2>
      {error && <p className="state__text">{error.message || String(error)}</p>}
      {onRetry && <button type="button" className="btn btn--secondary" onClick={() => onRetry()}>Try again</button>}
    </div>
  );
}

export function EmptyState({ icon = '☕', title, children, action }) {
  return (
    <div className="state">
      <span className="state__icon state__icon--soft" aria-hidden="true">{icon}</span>
      <h2 className="state__title">{title}</h2>
      {children && <p className="state__text">{children}</p>}
      {action}
    </div>
  );
}

// Grey placeholder cards while the menu loads (feels faster than a spinner).
export function CardSkeletons({ count = 6 }) {
  return (
    <div className="menu-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="menu-card menu-card--skeleton">
          <div className="skeleton skeleton--art" />
          <div className="menu-card__body">
            <div className="skeleton skeleton--line" />
            <div className="skeleton skeleton--line skeleton--short" />
          </div>
        </div>
      ))}
    </div>
  );
}
