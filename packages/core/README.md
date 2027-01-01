# bharatkit

Small, tested helpers for software that serves Indian businesses. Works in Node 18+ and modern bundlers, ESM and CommonJS, with TypeScript types.

```bash
npx jsr add @flowkaar/bharatkit     # npm, pnpm, yarn (from JSR)
deno add jsr:@flowkaar/bharatkit     # Deno
npm install bharatkit                # npm registry (coming soon)
```

| Area | Functions |
| --- | --- |
| GSTIN | `parseGstin`, `isValidGstin`, `gstinCheckDigit`, `stateFromGstCode` |
| PAN | `parsePan`, `isValidPan` |
| GST | `calculateGst` (CGST + SGST or IGST, inclusive or exclusive) |
| Money | `rupeesInWords`, `numberToIndianWords`, `formatINR`, `formatIndianNumber`, `formatINRCompact` |
| UPI | `upiPaymentLink`, `parseUpiLink`, `upiQrDataUrl`, `upiQrSvg`, `isValidVpa` |
| Mobile | `parseIndianMobile`, `isValidIndianMobile`, `whatsappLink` |
| Bank / post | `isValidIfsc`, `lookupIfsc`, `isValidPincode`, `lookupPincode` |

## Examples

```js
import { parseGstin, calculateGst, rupeesInWords, formatINR, upiPaymentLink, upiQrDataUrl } from 'bharatkit';

parseGstin('27AAPFU0939F1ZV'); // offline: valid means valid format
// { valid: true, state: 'Maharashtra', pan: 'AAPFU0939F', panHolderType: 'Firm / LLP', ... }

parseGstin('27AAPFU0939F1ZA').reason; // 'Check digit should be V'

calculateGst(1180, { rate: 18, inclusive: true });
// { taxableValue: 1000, cgst: 90, sgst: 90, igst: 0, totalTax: 180, total: 1180, rate: 18 }

rupeesInWords(125050.5);
// 'Rupees One Lakh Twenty Five Thousand Fifty and Fifty Paise Only'

formatINR(12345678.9);   // '₹1,23,45,678.90'

upiPaymentLink({ vpa: 'shop@okicici', name: 'My Shop', amount: 499, note: 'Order 42' });
// 'upi://pay?pa=shop@okicici&pn=My%20Shop&tn=Order%2042&am=499.00&cu=INR'

const png = await upiQrDataUrl({ vpa: 'shop@okicici', amount: 499 }); // data:image/png;base64,...
```

Lookups call free public APIs and need network access:

```js
import { lookupIfsc, lookupPincode } from 'bharatkit';

await lookupIfsc('HDFC0000001');   // bank, branch, city, state, UPI/NEFT/RTGS/IMPS flags
await lookupPincode('411018');     // district, state, post offices
```

`lookupIfsc` uses the open [Razorpay IFSC API](https://github.com/razorpay/ifsc). `lookupPincode` uses India Post data via `api.postalpincode.in`. Both accept `{ fetch }` so you can add caching or a proxy.

## What the checks do and don't prove

- **GSTIN** checks format, state code and the official check digit, all offline. `valid: true` means "valid format", not "verified". It does not prove the GSTIN is registered or active; for that use the GST portal or a GSP API.
- **PAN** checks format only. PAN has no public checksum.
- **UPI ID** checks shape only. Only the payer's app can confirm the account exists.

## n8n

Use the same helpers without code in n8n: [`n8n-nodes-bharatkit`](../n8n-nodes-bharatkit).

## License

MIT. Made by [Flowkaar](https://flowkaar.com), Pune.
