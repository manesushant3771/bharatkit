import type {
  IDataObject,
  IExecuteFunctions,
  INodeExecutionData,
  INodeProperties,
  INodeType,
  INodeTypeDescription,
} from 'n8n-workflow';
import { NodeOperationError } from 'n8n-workflow';
import {
  calculateGst,
  formatINR,
  formatINRCompact,
  formatIndianNumber,
  lookupIfsc,
  lookupPincode,
  parseGstin,
  parseIndianMobile,
  parsePan,
  rupeesInWords,
  upiPaymentLink,
  upiQrDataUrl,
  whatsappLink,
} from 'bharatkit';

const show = (...operation: string[]) => ({ displayOptions: { show: { operation } } });

const properties: INodeProperties[] = [
  {
    displayName: 'Operation',
    name: 'operation',
    type: 'options',
    noDataExpression: true,
    default: 'validateGstin',
    options: [
      { name: 'Amount in Words', value: 'amountInWords', action: 'Write an amount in words', description: 'Rupees and paise in words, Indian system (lakh, crore)' },
      { name: 'Calculate GST', value: 'calculateGst', action: 'Calculate GST', description: 'Split an amount into taxable value, CGST, SGST or IGST' },
      { name: 'Check GSTIN Format', value: 'validateGstin', action: 'Check the format of a GSTIN', description: 'Offline check of format, state code and check digit. Does not confirm the GSTIN is registered or active.' },
      { name: 'Format Rupees', value: 'formatInr', action: 'Format a rupee amount', description: '₹1,50,000.00 or ₹1.5 L' },
      { name: 'Look Up IFSC', value: 'lookupIfsc', action: 'Look up a bank branch by IFSC', description: 'Bank, branch, city and state for an IFSC code' },
      { name: 'Look Up PIN Code', value: 'lookupPincode', action: 'Look up a PIN code', description: 'District, state and post offices for a PIN code' },
      { name: 'UPI Payment Link', value: 'upiLink', action: 'Create a UPI payment link', description: 'upi://pay link, and optionally a QR code image' },
      { name: 'Validate Mobile Number', value: 'validateMobile', action: 'Validate an Indian mobile number', description: 'Normalise to +91 format and build a WhatsApp link' },
      { name: 'Validate PAN', value: 'validatePan', action: 'Validate a PAN', description: 'Check PAN format and holder type' },
    ],
  },
  { displayName: 'GSTIN', name: 'gstin', type: 'string', default: '', required: true, placeholder: '27AAPFU0939F1ZV', ...show('validateGstin') },
  { displayName: 'PAN', name: 'pan', type: 'string', default: '', required: true, placeholder: 'AAPFU0939F', ...show('validatePan') },
  { displayName: 'Amount', name: 'amount', type: 'number', default: 0, required: true, typeOptions: { numberPrecision: 2 }, ...show('calculateGst', 'amountInWords', 'formatInr') },
  { displayName: 'GST Rate (%)', name: 'rate', type: 'options', default: 18, options: [0, 0.25, 3, 5, 12, 18, 28, 40].map((r) => ({ name: `${r}%`, value: r })), ...show('calculateGst') },
  { displayName: 'Amount Includes GST', name: 'inclusive', type: 'boolean', default: false, ...show('calculateGst') },
  { displayName: 'Inter-State Sale (IGST)', name: 'interState', type: 'boolean', default: false, description: 'Whether the buyer is in another state. Inter-state sales use IGST; same-state sales use CGST + SGST.', ...show('calculateGst') },
  { displayName: 'Add "Only"', name: 'only', type: 'boolean', default: true, ...show('amountInWords') },
  {
    displayName: 'Style',
    name: 'style',
    type: 'options',
    default: 'full',
    options: [
      { name: 'Full (₹1,50,000.00)', value: 'full' },
      { name: 'No Symbol (1,50,000.00)', value: 'plain' },
      { name: 'Compact (₹1.5 L)', value: 'compact' },
    ],
    ...show('formatInr'),
  },
  { displayName: 'Mobile Number', name: 'mobile', type: 'string', default: '', required: true, placeholder: '+91 98765 43210', ...show('validateMobile') },
  { displayName: 'WhatsApp Message', name: 'whatsappMessage', type: 'string', default: '', description: 'Optional text to pre-fill in the WhatsApp link', ...show('validateMobile') },
  { displayName: 'Payee UPI ID', name: 'vpa', type: 'string', default: '', required: true, placeholder: 'shop@okicici', ...show('upiLink') },
  { displayName: 'Payee Name', name: 'payeeName', type: 'string', default: '', ...show('upiLink') },
  { displayName: 'Amount (₹)', name: 'upiAmount', type: 'number', default: 0, description: 'Leave 0 to let the payer enter the amount', typeOptions: { numberPrecision: 2 }, ...show('upiLink') },
  { displayName: 'Note', name: 'upiNote', type: 'string', default: '', placeholder: 'Invoice 1024', ...show('upiLink') },
  { displayName: 'Reference', name: 'upiReference', type: 'string', default: '', description: 'Your own order or invoice ID', ...show('upiLink') },
  { displayName: 'Add QR Code Image', name: 'qr', type: 'boolean', default: true, description: 'Whether to attach a PNG QR code as binary data', ...show('upiLink') },
  { displayName: 'Binary Property', name: 'binaryProperty', type: 'string', default: 'qr', displayOptions: { show: { operation: ['upiLink'], qr: [true] } } },
  { displayName: 'IFSC', name: 'ifsc', type: 'string', default: '', required: true, placeholder: 'HDFC0000001', ...show('lookupIfsc') },
  { displayName: 'PIN Code', name: 'pincode', type: 'string', default: '', required: true, placeholder: '411018', ...show('lookupPincode') },
];

export class BharatKit implements INodeType {
  description: INodeTypeDescription = {
    displayName: 'BharatKit',
    name: 'bharatKit',
    icon: 'file:bharatkit.svg',
    group: ['transform'],
    version: 1,
    subtitle: '={{$parameter["operation"]}}',
    description: 'Indian business helpers: GSTIN, PAN, GST, UPI, IFSC, PIN code, rupees in words',
    defaults: { name: 'BharatKit' },
    inputs: ['main'] as any,
    outputs: ['main'] as any,
    usableAsTool: true,
    properties,
  };

  async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
    const items = this.getInputData();
    const out: INodeExecutionData[] = [];
    // Route lookups through n8n's HTTP helper so proxies and timeouts follow the n8n setup.
    const fetch = async (url: string) => {
      const res = await this.helpers.httpRequest({ url, method: 'GET', json: true, returnFullResponse: true, ignoreHttpStatusErrors: true });
      return { ok: res.statusCode >= 200 && res.statusCode < 300, status: res.statusCode, json: async () => res.body };
    };

    for (let i = 0; i < items.length; i++) {
      try {
        const op = this.getNodeParameter('operation', i) as string;
        let json: IDataObject;
        let binary: INodeExecutionData['binary'];
        switch (op) {
          case 'validateGstin':
            json = { ...parseGstin(this.getNodeParameter('gstin', i) as string) };
            break;
          case 'validatePan':
            json = { ...parsePan(this.getNodeParameter('pan', i) as string) };
            break;
          case 'calculateGst':
            json = {
              ...calculateGst(this.getNodeParameter('amount', i) as number, {
                rate: this.getNodeParameter('rate', i) as number,
                inclusive: this.getNodeParameter('inclusive', i) as boolean,
                interState: this.getNodeParameter('interState', i) as boolean,
              }),
            };
            break;
          case 'amountInWords': {
            const amount = this.getNodeParameter('amount', i) as number;
            json = { amount, words: rupeesInWords(amount, { only: this.getNodeParameter('only', i) as boolean }) };
            break;
          }
          case 'formatInr': {
            const amount = this.getNodeParameter('amount', i) as number;
            const style = this.getNodeParameter('style', i) as string;
            const formatted = style === 'compact' ? formatINRCompact(amount) : style === 'plain' ? formatIndianNumber(amount) : formatINR(amount);
            json = { amount, formatted };
            break;
          }
          case 'validateMobile': {
            const info = parseIndianMobile(this.getNodeParameter('mobile', i) as string);
            const msg = this.getNodeParameter('whatsappMessage', i, '') as string;
            json = { ...info, whatsappLink: info.valid ? whatsappLink(info.national as string, msg || undefined) : undefined };
            break;
          }
          case 'upiLink': {
            const amount = this.getNodeParameter('upiAmount', i, 0) as number;
            const opts = {
              vpa: this.getNodeParameter('vpa', i) as string,
              name: (this.getNodeParameter('payeeName', i, '') as string) || undefined,
              amount: amount > 0 ? amount : undefined,
              note: (this.getNodeParameter('upiNote', i, '') as string) || undefined,
              reference: (this.getNodeParameter('upiReference', i, '') as string) || undefined,
            };
            json = { link: upiPaymentLink(opts) };
            if (this.getNodeParameter('qr', i, true) as boolean) {
              const prop = this.getNodeParameter('binaryProperty', i, 'qr') as string;
              const dataUrl = await upiQrDataUrl(opts);
              const buffer = Buffer.from(dataUrl.split(',')[1], 'base64');
              binary = { [prop]: await this.helpers.prepareBinaryData(buffer, 'upi-qr.png', 'image/png') };
            }
            break;
          }
          case 'lookupIfsc': {
            const ifsc = this.getNodeParameter('ifsc', i) as string;
            const found = await lookupIfsc(ifsc, { fetch });
            json = found ? { found: true, ...found } : { found: false, ifsc };
            break;
          }
          case 'lookupPincode': {
            const pin = this.getNodeParameter('pincode', i) as string;
            const found = await lookupPincode(pin, { fetch });
            json = found ? { found: true, ...(found as unknown as IDataObject) } : { found: false, pincode: pin };
            break;
          }
          default:
            throw new NodeOperationError(this.getNode(), `Unknown operation: ${op}`, { itemIndex: i });
        }
        out.push({ json, binary, pairedItem: { item: i } });
      } catch (error) {
        if (this.continueOnFail()) {
          out.push({ json: { error: (error as Error).message }, pairedItem: { item: i } });
          continue;
        }
        if (error instanceof NodeOperationError) throw error;
        throw new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
      }
    }
    return [out];
  }
}
