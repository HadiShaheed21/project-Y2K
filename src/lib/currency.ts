/** Indian Rupee display and payment utilities. Stored product values are not converted. */
export function formatInr(amount: number, locale: 'en' | 'ar' = 'en'): string {
  void locale;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

/** Converts an INR amount to the integer paise required by Razorpay. */
export function toInrPaise(amount: number): number {
  if (!Number.isFinite(amount) || amount < 0) throw new Error('INR amount must be a non-negative number.');
  return Math.round((amount + Number.EPSILON) * 100);
}

/** Compatibility export retained while callers migrate to the INR name. */
export const formatKwd = formatInr;
export const formatKwdArabic = formatInr;

/** Convert Arabic-Indic digits to Eastern Arabic numerals (for RTL display). */
export function arNum(n: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return Number(n).toFixed(3).replace(/\d/g, (d) => digits[parseInt(d, 10)]);
}

/** Parse an INR display string back to its stored numeric amount. */
export function parseInr(str: string): number {
  // Remove INR markers, Arabic numerals, and grouping separators.
  const cleaned = str
    .replace(/[₹inrINR]/g, '')
    .replace(/[٠-٩]/g, (d) => String.fromCharCode(0x30 + parseInt(d, 19) - 0x30))
    .replace(/,/g, '')
    .trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

export const parseKwd = parseInr;
