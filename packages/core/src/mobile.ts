export interface MobileInfo {
  valid: boolean;
  /** 10-digit national number, e.g. "9876543210". */
  national?: string;
  /** E.164 form, e.g. "+919876543210". */
  e164?: string;
  reason?: string;
}

/**
 * Parses an Indian mobile number written in any common way:
 * "98765 43210", "+91-98765-43210", "09876543210", "919876543210".
 */
export function parseIndianMobile(input: string): MobileInfo {
  let d = String(input ?? '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) {
    if (!d.startsWith('+91')) return { valid: false, reason: 'Not an Indian (+91) number' };
    d = d.slice(3);
  } else if (d.length === 12 && d.startsWith('91')) {
    d = d.slice(2);
  } else if (d.length === 11 && d.startsWith('0')) {
    d = d.slice(1);
  }
  if (!/^\d{10}$/.test(d)) return { valid: false, reason: 'Mobile number must have 10 digits' };
  if (!/^[6-9]/.test(d)) return { valid: false, reason: 'Indian mobile numbers start with 6, 7, 8 or 9' };
  return { valid: true, national: d, e164: `+91${d}` };
}

export function isValidIndianMobile(input: string): boolean {
  return parseIndianMobile(input).valid;
}

/** WhatsApp click-to-chat link, optionally with a pre-filled message. */
export function whatsappLink(mobile: string, message?: string): string {
  const info = parseIndianMobile(mobile);
  if (!info.valid) throw new Error(info.reason);
  const base = `https://wa.me/91${info.national}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}
