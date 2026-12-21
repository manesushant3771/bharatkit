const test = require('node:test');
const assert = require('node:assert/strict');
const b = require('../dist/cjs/index.js');

test('GSTIN: valid number parses with state and PAN', () => {
  const r = b.parseGstin(' 27aapfu0939f1zv ');
  assert.equal(r.valid, true);
  assert.equal(r.state, 'Maharashtra');
  assert.equal(r.pan, 'AAPFU0939F');
  assert.equal(r.panHolderType, 'Firm / LLP');
  assert.equal(r.entityNumber, '1');
});

test('GSTIN: wrong check digit, length, state and format are rejected', () => {
  assert.match(b.parseGstin('27AAPFU0939F1ZA').reason, /Check digit should be V/);
  assert.match(b.parseGstin('27AAPFU0939F1Z').reason, /15 characters/);
  assert.match(b.parseGstin('39AAPFU0939F1Z' + b.gstinCheckDigit('39AAPFU0939F1Z')).reason, /Unknown state/);
  assert.equal(b.isValidGstin('2AAAPFU0939F1ZV'), false);
  assert.equal(b.isValidGstin(''), false);
});

test('GSTIN: check digit round-trips for generated numbers', () => {
  for (const base of ['29AAGCB7383J1Z', '07AAACR5055K1Z', '33ABCPE1234F2Z']) {
    assert.equal(b.isValidGstin(base + b.gstinCheckDigit(base)), true);
  }
});

test('PAN', () => {
  assert.equal(b.isValidPan('abcpe1234f'), true);
  assert.equal(b.parsePan('ABCPE1234F').holderType, 'Individual');
  assert.equal(b.isValidPan('ABCXE1234F'), false);
  assert.equal(b.isValidPan('ABCPE12345'), false);
});

test('GST calculation: exclusive, inclusive, inter-state', () => {
  assert.deepEqual(b.calculateGst(1000, { rate: 18 }), { taxableValue: 1000, rate: 18, cgst: 90, sgst: 90, igst: 0, totalTax: 180, total: 1180 });
  assert.deepEqual(b.calculateGst(1180, { rate: 18, inclusive: true }), { taxableValue: 1000, rate: 18, cgst: 90, sgst: 90, igst: 0, totalTax: 180, total: 1180 });
  assert.equal(b.calculateGst(1000, { rate: 18, interState: true }).igst, 180);
  const r = b.calculateGst(999, { rate: 5, inclusive: true });
  assert.equal(Math.round((r.taxableValue + r.totalTax) * 100) / 100, 999);
  assert.throws(() => b.calculateGst(100, { rate: -1 }));
});

test('Rupees in words (Indian system)', () => {
  assert.equal(b.rupeesInWords(0), 'Rupees Zero Only');
  assert.equal(b.rupeesInWords(4999), 'Rupees Four Thousand Nine Hundred Ninety Nine Only');
  assert.equal(b.rupeesInWords(125050.5), 'Rupees One Lakh Twenty Five Thousand Fifty and Fifty Paise Only');
  assert.equal(b.rupeesInWords('1,00,00,000'), 'Rupees One Crore Only');
  assert.equal(b.rupeesInWords(10.999), 'Rupees Eleven Only');
  assert.equal(b.rupeesInWords(250, { only: false, currency: 'INR' }), 'INR Two Hundred Fifty');
  assert.equal(b.numberToIndianWords(1000000000n), 'One Hundred Crore');
});

test('Indian number formatting', () => {
  assert.equal(b.formatIndianNumber(12345678.9), '1,23,45,678.90');
  assert.equal(b.formatIndianNumber(999, 0), '999');
  assert.equal(b.formatINR(150000), '₹1,50,000.00');
  assert.equal(b.formatINR(-1500, { decimals: 0 }), '-₹1,500');
  assert.equal(b.formatINRCompact(2500000), '₹25 L');
  assert.equal(b.formatINRCompact(123000000), '₹12.3 Cr');
  assert.equal(b.formatINRCompact(45000), '₹45 K');
});

test('Indian mobile numbers', () => {
  for (const s of ['9876543210', '+91 98765 43210', '+91-98765-43210', '09876543210', '919876543210']) {
    assert.equal(b.parseIndianMobile(s).e164, '+919876543210', s);
  }
  assert.equal(b.isValidIndianMobile('5876543210'), false);
  assert.equal(b.isValidIndianMobile('+14155550100'), false);
  assert.equal(b.whatsappLink('98765 43210', 'Hi there'), 'https://wa.me/919876543210?text=Hi%20there');
});

test('UPI link and QR', async () => {
  const link = b.upiPaymentLink({ vpa: 'flowkaar@okicici', name: 'Flowkaar', amount: 4999, note: 'Invoice 1024' });
  assert.equal(link, 'upi://pay?pa=flowkaar@okicici&pn=Flowkaar&tn=Invoice%201024&am=4999.00&cu=INR');
  assert.deepEqual(b.parseUpiLink(link), { vpa: 'flowkaar@okicici', name: 'Flowkaar', amount: 4999, note: 'Invoice 1024', reference: undefined, merchantCode: undefined, currency: 'INR' });
  assert.throws(() => b.upiPaymentLink({ vpa: 'not-a-vpa' }));
  assert.throws(() => b.upiPaymentLink({ vpa: 'shop@ybl', amount: 0 }));
  assert.match(await b.upiQrDataUrl({ vpa: 'shop@ybl' }), /^data:image\/png;base64,/);
  assert.match(await b.upiQrSvg({ vpa: 'shop@ybl', amount: 10 }), /^<svg/);
});

test('IFSC and pincode format', () => {
  assert.equal(b.isValidIfsc('HDFC0000001'), true);
  assert.equal(b.isValidIfsc('hdfc0000001'), true);
  assert.equal(b.isValidIfsc('HDFC1000001'), false);
  assert.equal(b.isValidPincode('411018'), true);
  assert.equal(b.isValidPincode('011018'), false);
});

const fakeFetch = (status, body) => async () => ({ ok: status >= 200 && status < 300, status, json: async () => body });

test('lookupIfsc maps the Razorpay response', async () => {
  const r = await b.lookupIfsc('hdfc0000001', { fetch: fakeFetch(200, { IFSC: 'HDFC0000001', BANK: 'HDFC Bank', BRANCH: 'KAMALA MILLS', ADDRESS: 'x', CITY: 'MUMBAI', DISTRICT: 'MUMBAI', STATE: 'MAHARASHTRA', MICR: '', UPI: true }) });
  assert.equal(r.bank, 'HDFC Bank');
  assert.equal(r.micr, undefined);
  assert.equal(await b.lookupIfsc('HDFC0000001', { fetch: fakeFetch(404, 'Not Found') }), null);
  await assert.rejects(b.lookupIfsc('BAD', { fetch: fakeFetch(200, {}) }));
});

test('lookupPincode maps the India Post response', async () => {
  const body = [{ Status: 'Success', PostOffice: [{ Name: 'Pimpri Colony', BranchType: 'Sub Post Office', DeliveryStatus: 'Delivery', District: 'Pune', Division: 'Pune Mofussil', State: 'Maharashtra' }] }];
  const r = await b.lookupPincode(411017, { fetch: fakeFetch(200, body) });
  assert.equal(r.district, 'Pune');
  assert.equal(r.postOffices.length, 1);
  assert.equal(await b.lookupPincode('999999', { fetch: fakeFetch(200, [{ Status: 'Error', PostOffice: null }]) }), null);
});

test('state codes', () => {
  assert.equal(b.stateFromGstCode(7), 'Delhi');
  assert.equal(b.stateFromGstCode('27'), 'Maharashtra');
});
