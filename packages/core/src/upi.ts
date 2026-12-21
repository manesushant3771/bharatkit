import QRCode from 'qrcode';

const VPA_RE = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9.-]{1,64}$/;

/** Checks the shape of a UPI ID (VPA), e.g. "shop@okicici". Does not check it exists. */
export function isValidVpa(vpa: string): boolean {
  return VPA_RE.test(String(vpa ?? '').trim());
}

export interface UpiPaymentOptions {
  /** Payee UPI ID (VPA), e.g. "shop@okicici". Required. */
  vpa: string;
  /** Payee name shown in the payer's app. */
  name?: string;
  /** Amount in rupees. Leave out to let the payer type it. */
  amount?: number;
  /** Short note shown to the payer, e.g. "Invoice 1024". */
  note?: string;
  /** Your own transaction reference, e.g. an invoice or order id. */
  reference?: string;
  /** Merchant category code, for registered merchants only. */
  merchantCode?: string;
}

/**
 * Builds a "upi://pay" deep link that opens any UPI app (GPay, PhonePe, Paytm, BHIM...).
 * Follows the NPCI UPI linking specification parameter names.
 */
export function upiPaymentLink(options: UpiPaymentOptions): string {
  const { vpa, name, amount, note, reference, merchantCode } = options;
  if (!isValidVpa(vpa)) throw new Error(`Invalid UPI ID: ${vpa}`);
  const params: [string, string][] = [['pa', vpa.trim()]];
  if (name) params.push(['pn', name]);
  if (merchantCode) params.push(['mc', merchantCode]);
  if (reference) params.push(['tr', reference]);
  if (note) params.push(['tn', note]);
  if (amount !== undefined) {
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('amount must be a positive number');
    params.push(['am', amount.toFixed(2)]);
  }
  params.push(['cu', 'INR']);
  // Keep "@" readable: some UPI apps reject a percent-encoded VPA.
  const query = params.map(([k, v]) => `${k}=${encodeURIComponent(v).replace(/%40/g, '@')}`).join('&');
  return `upi://pay?${query}`;
}

export interface UpiQrOptions {
  /** Image width in pixels (PNG) or user units (SVG). Default 320. */
  width?: number;
  /** Quiet-zone width in modules. Default 2. */
  margin?: number;
}

/** UPI payment QR as a PNG data URL ("data:image/png;base64,..."). */
export async function upiQrDataUrl(options: UpiPaymentOptions, qr: UpiQrOptions = {}): Promise<string> {
  return QRCode.toDataURL(upiPaymentLink(options), { width: qr.width ?? 320, margin: qr.margin ?? 2, errorCorrectionLevel: 'M' });
}

/** UPI payment QR as an SVG string. */
export async function upiQrSvg(options: UpiPaymentOptions, qr: UpiQrOptions = {}): Promise<string> {
  return QRCode.toString(upiPaymentLink(options), { type: 'svg', width: qr.width ?? 320, margin: qr.margin ?? 2, errorCorrectionLevel: 'M' });
}

/** Parses a "upi://pay?..." link back into its fields. */
export function parseUpiLink(link: string): UpiPaymentOptions & { currency?: string } {
  const m = /^upi:\/\/pay\?(.*)$/i.exec(String(link ?? '').trim());
  if (!m) throw new Error('Not a upi://pay link');
  const p = new URLSearchParams(m[1]);
  const amount = p.get('am');
  return {
    vpa: p.get('pa') ?? '',
    name: p.get('pn') ?? undefined,
    amount: amount ? Number(amount) : undefined,
    note: p.get('tn') ?? undefined,
    reference: p.get('tr') ?? undefined,
    merchantCode: p.get('mc') ?? undefined,
    currency: p.get('cu') ?? undefined,
  };
}
