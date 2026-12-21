const PAN_RE = /^[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z]$/;

/** Holder type, from the 4th character of a PAN. */
export const PAN_HOLDER_TYPES: Readonly<Record<string, string>> = Object.freeze({
  A: 'Association of Persons (AOP)',
  B: 'Body of Individuals (BOI)',
  C: 'Company',
  F: 'Firm / LLP',
  G: 'Government',
  H: 'Hindu Undivided Family (HUF)',
  J: 'Artificial Juridical Person',
  L: 'Local Authority',
  P: 'Individual',
  T: 'Trust',
});

export interface PanInfo {
  valid: boolean;
  pan: string;
  holderType?: string;
  reason?: string;
}

/** Normalises a PAN: trims, removes spaces, upper-cases. */
export function normalizePan(pan: string): string {
  return String(pan ?? '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Checks the structure of a PAN (Permanent Account Number).
 * PAN has no public checksum, so this only proves the format is right,
 * not that the PAN was issued.
 */
export function isValidPan(pan: string): boolean {
  return PAN_RE.test(normalizePan(pan));
}

export function parsePan(pan: string): PanInfo {
  const p = normalizePan(pan);
  if (p.length !== 10) return { valid: false, pan: p, reason: 'PAN must be 10 characters' };
  if (!PAN_RE.test(p)) return { valid: false, pan: p, reason: 'PAN format must be AAAPA9999A' };
  return { valid: true, pan: p, holderType: PAN_HOLDER_TYPES[p[3]] };
}
