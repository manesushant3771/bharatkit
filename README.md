# BharatKit

Open-source building blocks for software that serves Indian businesses: GSTIN and PAN format checks, GST calculation, UPI payment links and QR codes, rupees in words, lakh/crore formatting, IFSC and PIN code lookup, and Indian mobile numbers.

| Package | What it is |
| --- | --- |
| [`bharatkit`](packages/core) | TypeScript library for Node and the browser (ESM + CommonJS) |
| [`n8n-nodes-bharatkit`](packages/n8n-nodes-bharatkit) | n8n community node with the same features, no code needed |

```js
import { parseGstin, rupeesInWords, upiPaymentLink } from 'bharatkit';

parseGstin('27AAPFU0939F1ZV').state;   // 'Maharashtra' (offline format check)
rupeesInWords(4999);                     // 'Rupees Four Thousand Nine Hundred Ninety Nine Only'
upiPaymentLink({ vpa: 'shop@okicici', amount: 499 });
```

The GSTIN check runs offline. `valid: true` means the number has a valid format, not that it is registered or active.

## Develop

```bash
npm install
npm test        # builds both packages and runs all tests
```

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT. Made by [Flowkaar](https://flowkaar.com), Pune.
