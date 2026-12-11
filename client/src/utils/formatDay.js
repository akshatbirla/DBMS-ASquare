export function formatShowDay(dateStr) {
  if (!dateStr) return 'TBA';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return String(dateStr);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatGateTime(timeStr) {
  if (!timeStr) return '';
  const [h, m] = String(timeStr).split(':');
  const hour = parseInt(h, 10);
  if (Number.isNaN(hour)) return timeStr;
  const suffix = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

export function formatDateTime(ts) {
  if (!ts) return '';
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return String(ts);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatRupees(price) {
  const num = Number(price || 0);
  if (num === 0) return 'Free';
  return `₹${num.toFixed(0)}`;
}

export function roleHomePath(role) {
  if (role === 'admin') return '/control/overview';
  if (role === 'crew') return '/crew/overview';
  return '/my/home';
}

export function roleDisplayName(role) {
  if (role === 'admin') return 'Control Room';
  if (role === 'crew') return 'Crew Lead';
  return 'Guest';
}
