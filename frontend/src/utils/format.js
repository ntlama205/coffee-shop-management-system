const CURRENCY = import.meta.env.VITE_CURRENCY_SYMBOL || 'M';

const number = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatMoney(amount) {
  return `${CURRENCY} ${number.format(Number(amount) || 0)}`;
}

export function formatTime(iso) {
  return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(iso) {
  return new Date(iso).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

// "2026-11-08" -> "Sun 8 Nov"
export function formatShortDate(dateString) {
  return new Date(`${dateString}T12:00:00`).toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' });
}

// "3 min ago", "2 h ago"
export function timeAgo(iso) {
  const minutes = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return formatDateTime(iso);
}

export function pluralise(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
