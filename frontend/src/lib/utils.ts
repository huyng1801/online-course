import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...values: ClassValue[]) {
  return twMerge(clsx(values));
}

export function formatPrice(value: string | number, currency = 'VND') {
  const n = typeof value === 'string' ? Number(value) : value;
  if (!isFinite(n)) return '-';
  if (n === 0) return 'Miễn phí';
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency, maximumFractionDigits: 0 }).format(
    n,
  );
}

export function formatDuration(seconds: number | null | undefined) {
  if (!seconds || seconds <= 0) return '—';
  if (seconds < 60) return `${seconds} giây`;

  const totalMinutes = Math.floor(seconds / 60);
  const remainingSeconds = Math.floor(seconds % 60);
  if (totalMinutes < 60) {
    if (remainingSeconds === 0) return `${totalMinutes} phút`;
    return `${totalMinutes} phút ${remainingSeconds} giây`;
  }

  const hours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  if (remainingMinutes === 0) return `${hours} giờ`;
  return `${hours} giờ ${remainingMinutes} phút`;
}

export function shortHash(hash: string, head = 8, tail = 6) {
  if (!hash) return '';
  if (hash.length <= head + tail + 3) return hash;
  return `${hash.slice(0, head)}…${hash.slice(-tail)}`;
}
