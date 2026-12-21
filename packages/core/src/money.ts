const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  const t = TENS[Math.floor(n / 10)];
  const o = ONES[n % 10];
  return o ? `${t} ${o}` : t;
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (h) parts.push(`${ONES[h]} Hundred`);
  if (rest) parts.push(twoDigits(rest));
  return parts.join(' ');
}

/** Whole number to words in the Indian system (thousand, lakh, crore). */
export function numberToIndianWords(value: number | bigint): string {
  let n = typeof value === 'bigint' ? value : BigInt(Math.trunc(Number(value)));
  if (n < 0n) return `Minus ${numberToIndianWords(-n)}`;
  if (n === 0n) return 'Zero';
  const parts: string[] = [];
  const crore = n / 10000000n;
  n %= 10000000n;
  if (crore > 0n) parts.push(`${numberToIndianWords(crore)} Crore`);
  const lakh = Number(n / 100000n);
  n %= 100000n;
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  const thousand = Number(n / 1000n);
  n %= 1000n;
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (n > 0n) parts.push(threeDigits(Number(n)));
  return parts.join(' ');
}

export interface RupeesInWordsOptions {
  /** Add "Only" at the end, as on cheques and invoices. Default true. */
  only?: boolean;
  /** Prefix word. Default "Rupees". */
  currency?: string;
}

/**
 * Amount in words for invoices and cheques.
 * rupeesInWords(125050.5) -> "Rupees One Lakh Twenty Five Thousand Fifty and Fifty Paise Only"
 */
export function rupeesInWords(amount: number | string, options: RupeesInWordsOptions = {}): string {
  const { only = true, currency = 'Rupees' } = options;
  const num = typeof amount === 'string' ? Number(amount.replace(/[,₹\s]/g, '')) : amount;
  if (!Number.isFinite(num)) throw new Error('amount must be a finite number');
  const negative = num < 0;
  const totalPaise = Math.round(Math.abs(num) * 100);
  const rupees = Math.floor(totalPaise / 100);
  const paise = totalPaise % 100;
  let words = `${currency} ${numberToIndianWords(rupees)}`;
  if (paise) words += ` and ${twoDigits(paise)} Paise`;
  if (only) words += ' Only';
  return negative ? `Minus ${words}` : words;
}

/** Groups digits the Indian way: 12345678.9 -> "1,23,45,678.90". */
export function formatIndianNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value)) throw new Error('value must be a finite number');
  const negative = value < 0;
  const [intPart, frac] = Math.abs(value).toFixed(decimals).split('.');
  const last3 = intPart.slice(-3);
  const rest = intPart.slice(0, -3);
  const grouped = rest ? `${rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',')},${last3}` : last3;
  return `${negative ? '-' : ''}${grouped}${frac ? `.${frac}` : ''}`;
}

/** Formats rupees: formatINR(150000) -> "₹1,50,000.00". */
export function formatINR(value: number, options: { decimals?: number; symbol?: string } = {}): string {
  const { decimals = 2, symbol = '₹' } = options;
  const s = formatIndianNumber(value, decimals);
  return s.startsWith('-') ? `-${symbol}${s.slice(1)}` : `${symbol}${s}`;
}

/** Short form: 2500000 -> "₹25 L", 123000000 -> "₹12.3 Cr", 45000 -> "₹45 K". */
export function formatINRCompact(value: number, options: { decimals?: number; symbol?: string } = {}): string {
  const { decimals = 1, symbol = '₹' } = options;
  if (!Number.isFinite(value)) throw new Error('value must be a finite number');
  const sign = value < 0 ? '-' : '';
  const v = Math.abs(value);
  const fmt = (n: number) => String(Number(n.toFixed(decimals)));
  if (v >= 1e7) return `${sign}${symbol}${fmt(v / 1e7)} Cr`;
  if (v >= 1e5) return `${sign}${symbol}${fmt(v / 1e5)} L`;
  if (v >= 1e3) return `${sign}${symbol}${fmt(v / 1e3)} K`;
  return `${sign}${symbol}${fmt(v)}`;
}
