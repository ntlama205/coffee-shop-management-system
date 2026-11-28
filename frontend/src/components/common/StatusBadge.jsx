export default function StatusBadge({ status, size = 'md' }) {
  return (
    <span className={`badge badge--${status.toLowerCase()} badge--${size}`}>
      <span className="badge__dot" aria-hidden="true" />
      {status}
    </span>
  );
}
