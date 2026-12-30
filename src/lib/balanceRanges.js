export const BALANCE_RANGES = [
  'Below ₦10k',
  '₦10k - ₦50k',
  '₦50k - ₦100k',
  '₦100k - ₦500k',
  '₦500k - ₦1M',
  'Above ₦1M',
];

export function hasBalanceRange(value) {
  return typeof value === 'string' && value.trim().length > 0;
}
