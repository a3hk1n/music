import { toPersianDigits } from './date.js';

export function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

export function formatNum(n) {
  return toPersianDigits(n ?? 0);
}

export function formatTime(t) {
  return toPersianDigits(t || '—');
}

export function fullName(person) {
  if (!person) return 'نامشخص';
  return `${person.firstName || ''} ${person.lastName || ''}`.trim();
}
