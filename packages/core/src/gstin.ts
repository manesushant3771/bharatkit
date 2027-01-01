import { PAN_HOLDER_TYPES } from './pan.js';
import { GST_STATE_CODES } from './states.js';

const CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const GSTIN_RE = /^[0-9]{2}[A-Z]{3}[ABCFGHJLPT][A-Z][0-9]{4}[A-Z][1-9A-Z][A-Z0-9][0-9A-Z]$/;

export interface GstinInfo {
  /** True when the format is valid. Does not mean the GSTIN is registered or active. */
  valid: boolean;
  gstin: string;
  reason?: string;
  stateCode?: string;
  state?: string;
  pan?: string;
  panHolderType?: string;
  /** Registration number for the same PAN in the same state (1 = first). */
  entityNumber?: string;
  checkDigit?: string;
}

/** Normalises a GSTIN: trims, removes spaces, upper-cases. */
export function normalizeGstin(gstin: string): string {
  return String(gstin ?? '').replace(/\s+/g, '').toUpperCase();
}

/**
 * Computes the 15th (check) character for the first 14 characters of a GSTIN,
 * using the official modulus-36 scheme.
 */
export function gstinCheckDigit(first14: string): string {
  const s = normalizeGstin(first14);
  if (s.length !== 14) throw new Error('gstinCheckDigit needs exactly 14 characters');
  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const v = CHARS.indexOf(s[i]);
    if (v < 0) throw new Error(`Invalid character "${s[i]}" in GSTIN`);
    const product = v * (i % 2 === 0 ? 1 : 2);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return CHARS[(36 - (sum % 36)) % 36];
}

/**
 * Offline GSTIN format check: structure, state code and check digit.
 * A valid format does not mean the GSTIN is registered or active.
 */
export function parseGstin(gstin: string): GstinInfo {
  const g = normalizeGstin(gstin);
  if (g.length !== 15) return { valid: false, gstin: g, reason: 'GSTIN must be 15 characters' };
  if (!GSTIN_RE.test(g)) return { valid: false, gstin: g, reason: 'GSTIN format is wrong' };
  const stateCode = g.slice(0, 2);
  const state = GST_STATE_CODES[stateCode];
  if (!state) return { valid: false, gstin: g, stateCode, reason: `Unknown state code ${stateCode}` };
  const expected = gstinCheckDigit(g.slice(0, 14));
  if (expected !== g[14]) {
    return { valid: false, gstin: g, stateCode, state, reason: `Check digit should be ${expected}` };
  }
  const pan = g.slice(2, 12);
  return {
    valid: true,
    gstin: g,
    stateCode,
    state,
    pan,
    panHolderType: PAN_HOLDER_TYPES[pan[3]],
    entityNumber: g[12],
    checkDigit: g[14],
  };
}

/**
 * True when the GSTIN has a valid format: right structure, known state code and
 * correct check digit. Does not check that it is registered or active.
 */
export function isValidGstin(gstin: string): boolean {
  return parseGstin(gstin).valid;
}
