export function formatCurrency(amount, symbol = '₹') {
  const num = Number(amount) || 0;
  return `${symbol}${num.toLocaleString('en-IN', {
    minimumFractionDigits: num % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isToday(iso) {
  if (!iso) return false;
  const d = new Date(iso);
  const now = new Date();
  return (
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear()
  );
}

export const CATEGORY_BADGE_COLORS = {
  Earrings: 'bg-amber-50 text-amber-800 border-amber-200',
  'Hair Accessories': 'bg-pink-50 text-pink-800 border-pink-200',
  Dresses: 'bg-rose-50 text-rose-800 border-rose-200',
  Sarees: 'bg-purple-50 text-purple-800 border-purple-200',
  'Ladies Clothing': 'bg-fuchsia-50 text-fuchsia-800 border-fuchsia-200',
  Cosmetics: 'bg-red-50 text-red-800 border-red-200',
  Jewellery: 'bg-yellow-50 text-yellow-800 border-yellow-200',
  Handbags: 'bg-stone-100 text-stone-800 border-stone-200',
  Bangles: 'bg-orange-50 text-orange-800 border-orange-200',
  Stationery: 'bg-sky-50 text-sky-800 border-sky-200',
  Sanitary: 'bg-teal-50 text-teal-800 border-teal-200',
};

export function getCategoryBadgeClass(category) {
  return CATEGORY_BADGE_COLORS[category] || 'bg-rose-50 text-rose-800 border-rose-200';
}
