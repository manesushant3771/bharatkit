# n8n-nodes-bharatkit

An [n8n](https://n8n.io) community node for Indian business workflows, built on [`bharatkit`](../core).

## Operations

| Operation | Output |
| --- | --- |
| Validate PAN | `valid`, `holderType` |
| Calculate GST | `taxableValue`, `cgst`, `sgst`, `igst`, `totalTax`, `total` |
| Check GSTIN Format | `valid`, `reason`, `state`, `pan`, `panHolderType` |
| Amount in Words | `words`, e.g. "Rupees One Lakh Only" |
| Format Rupees | `₹1,50,000.00`, `1,50,000.00` or `₹1.5 L` |
| Validate Mobile Number | `valid`, `e164` (+91...), `whatsappLink` |
| UPI Payment Link | `link` (upi://pay...) and an optional PNG QR code as binary data |
| Look Up IFSC | bank, branch, city, state, payment modes |
| Look Up PIN Code | district, state, post offices |

Check GSTIN Format works offline. `valid: true` means the GSTIN has a valid format, not that it is registered or active.

The node can also be used as a tool by n8n AI Agents.

## Install

In n8n: **Settings → Community Nodes → Install**, then enter `n8n-nodes-bharatkit`.

Self-hosted with npm: `npm install n8n-nodes-bharatkit` in your n8n custom folder (`~/.n8n/custom`), then restart n8n.

## Example uses

- Check the format of a customer's GSTIN on a lead form before it reaches your CRM.
- Send a WhatsApp reminder with a UPI link and QR for an unpaid invoice.
- Fill "amount in words" and the GST split on a Google Docs invoice template.
- Fill city and state from a PIN code in a delivery form.

## License

MIT. Made by [Flowkaar](https://flowkaar.com), Pune.
