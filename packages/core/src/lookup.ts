type FetchLike = (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<any> }>;

export interface LookupOptions {
  /** Custom fetch (for tests, proxies or caching). Defaults to global fetch. */
  fetch?: FetchLike;
}

function getFetch(options?: LookupOptions): FetchLike {
  const f = options?.fetch ?? (globalThis as any).fetch;
  if (!f) throw new Error('No fetch available: use Node 18+ or pass options.fetch');
  return f;
}

const IFSC_RE = /^[A-Z]{4}0[A-Z0-9]{6}$/;

/** Checks IFSC format: 4 letters (bank), 0, then 6 letters/digits (branch). */
export function isValidIfsc(ifsc: string): boolean {
  return IFSC_RE.test(String(ifsc ?? '').trim().toUpperCase());
}

export interface IfscDetails {
  ifsc: string;
  bank: string;
  branch: string;
  address: string;
  city: string;
  district: string;
  state: string;
  micr?: string;
  upi?: boolean;
  neft?: boolean;
  rtgs?: boolean;
  imps?: boolean;
}

/**
 * Looks up bank and branch for an IFSC using the free, open Razorpay IFSC API
 * (https://github.com/razorpay/ifsc). Returns null when the code is not found.
 */
export async function lookupIfsc(ifsc: string, options?: LookupOptions): Promise<IfscDetails | null> {
  const code = String(ifsc ?? '').trim().toUpperCase();
  if (!IFSC_RE.test(code)) throw new Error(`Invalid IFSC format: ${ifsc}`);
  const res = await getFetch(options)(`https://ifsc.razorpay.com/${code}`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`IFSC lookup failed with HTTP ${res.status}`);
  const d = await res.json();
  return {
    ifsc: d.IFSC,
    bank: d.BANK,
    branch: d.BRANCH,
    address: d.ADDRESS,
    city: d.CITY,
    district: d.DISTRICT,
    state: d.STATE,
    micr: d.MICR || undefined,
    upi: d.UPI,
    neft: d.NEFT,
    rtgs: d.RTGS,
    imps: d.IMPS,
  };
}

const PIN_RE = /^[1-9][0-9]{5}$/;

/** Checks Indian PIN code format (6 digits, not starting with 0). */
export function isValidPincode(pin: string | number): boolean {
  return PIN_RE.test(String(pin ?? '').replace(/\s+/g, ''));
}

export interface PostOffice {
  name: string;
  branchType: string;
  deliveryStatus: string;
  district: string;
  division: string;
  state: string;
}

export interface PincodeDetails {
  pincode: string;
  district: string;
  state: string;
  postOffices: PostOffice[];
}

/**
 * Looks up district, state and post offices for a PIN code using the free
 * India Post data API at api.postalpincode.in. Returns null when not found.
 */
export async function lookupPincode(pin: string | number, options?: LookupOptions): Promise<PincodeDetails | null> {
  const code = String(pin ?? '').replace(/\s+/g, '');
  if (!PIN_RE.test(code)) throw new Error(`Invalid PIN code: ${pin}`);
  const res = await getFetch(options)(`https://api.postalpincode.in/pincode/${code}`);
  if (!res.ok) throw new Error(`PIN code lookup failed with HTTP ${res.status}`);
  const body = await res.json();
  const first = Array.isArray(body) ? body[0] : undefined;
  if (!first || first.Status !== 'Success' || !Array.isArray(first.PostOffice) || first.PostOffice.length === 0) return null;
  const offices: PostOffice[] = first.PostOffice.map((o: any) => ({
    name: o.Name,
    branchType: o.BranchType,
    deliveryStatus: o.DeliveryStatus,
    district: o.District,
    division: o.Division,
    state: o.State,
  }));
  return { pincode: code, district: offices[0].district, state: offices[0].state, postOffices: offices };
}
