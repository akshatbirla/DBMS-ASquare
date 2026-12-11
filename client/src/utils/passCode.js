export function formatPassLabel(passCode) {
  if (!passCode) return 'FST-PENDING';
  return String(passCode).toUpperCase();
}
