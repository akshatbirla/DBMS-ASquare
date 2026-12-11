export function formatMoney(amount) {
  const num = Number(amount || 0);
  if (num === 0) return 'Free';
  return `₹${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}
