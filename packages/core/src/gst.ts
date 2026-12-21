export interface GstOptions {
  /** GST rate in percent, e.g. 18. */
  rate: number;
  /** true when `amount` already includes GST. Default false. */
  inclusive?: boolean;
  /** true for a sale to another state (IGST). Default false (CGST + SGST). */
  interState?: boolean;
  /** Decimal places to round to. Default 2. */
  decimals?: number;
}

export interface GstBreakup {
  taxableValue: number;
  rate: number;
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
  total: number;
}

function round(n: number, d: number): number {
  const f = 10 ** d;
  return Math.round((n + Number.EPSILON) * f) / f;
}

/**
 * Splits an amount into taxable value and GST.
 * Intra-state sales get CGST + SGST (half each); inter-state sales get IGST.
 */
export function calculateGst(amount: number, options: GstOptions): GstBreakup {
  const { rate, inclusive = false, interState = false, decimals = 2 } = options;
  if (!Number.isFinite(amount)) throw new Error('amount must be a finite number');
  if (!Number.isFinite(rate) || rate < 0) throw new Error('rate must be a non-negative number');
  const taxable = inclusive ? amount / (1 + rate / 100) : amount;
  const tax = (taxable * rate) / 100;
  let cgst = 0;
  let sgst = 0;
  let igst = 0;
  if (interState) {
    igst = round(tax, decimals);
  } else {
    cgst = round(tax / 2, decimals);
    sgst = round(tax / 2, decimals);
  }
  const taxableValue = round(taxable, decimals);
  const totalTax = round(cgst + sgst + igst, decimals);
  const total = inclusive ? round(amount, decimals) : round(taxableValue + totalTax, decimals);
  return { taxableValue: inclusive ? round(total - totalTax, decimals) : taxableValue, rate, cgst, sgst, igst, totalTax, total };
}
