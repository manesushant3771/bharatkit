const test = require('node:test');
const assert = require('node:assert/strict');
const { BharatKit } = require('../dist/nodes/BharatKit/BharatKit.node.js');

// Minimal stand-in for n8n's IExecuteFunctions.
function ctx(paramsPerItem, { httpBody, httpStatus = 200, continueOnFail = false } = {}) {
  return {
    getInputData: () => paramsPerItem.map(() => ({ json: {} })),
    getNodeParameter: (name, i, fallback) => (name in paramsPerItem[i] ? paramsPerItem[i][name] : fallback),
    getNode: () => ({ name: 'BharatKit', type: 'bharatKit', typeVersion: 1, parameters: {} }),
    continueOnFail: () => continueOnFail,
    helpers: {
      httpRequest: async () => ({ statusCode: httpStatus, body: httpBody }),
      prepareBinaryData: async (buf, fileName, mimeType) => ({ data: buf.toString('base64'), fileName, mimeType }),
    },
  };
}
const run = (params, opts) => new BharatKit().execute.call(ctx(params, opts)).then((r) => r[0]);

test('description lists every operation once', () => {
  const ops = new BharatKit().description.properties[0].options.map((o) => o.value);
  assert.equal(new Set(ops).size, 9);
});

test('validate GSTIN', async () => {
  const [r] = await run([{ operation: 'validateGstin', gstin: '27AAPFU0939F1ZV' }]);
  assert.equal(r.json.valid, true);
  assert.equal(r.json.state, 'Maharashtra');
});

test('calculate GST and amount in words', async () => {
  const [a, b] = await run([
    { operation: 'calculateGst', amount: 1000, rate: 18, inclusive: false, interState: false },
    { operation: 'amountInWords', amount: 1180, only: true },
  ]);
  assert.equal(a.json.total, 1180);
  assert.equal(b.json.words, 'Rupees One Thousand One Hundred Eighty Only');
});

test('UPI link with QR binary', async () => {
  const [r] = await run([{ operation: 'upiLink', vpa: 'shop@ybl', payeeName: 'Shop', upiAmount: 250, qr: true, binaryProperty: 'qr' }]);
  assert.match(r.json.link, /^upi:\/\/pay\?pa=shop@ybl/);
  assert.equal(r.binary.qr.mimeType, 'image/png');
});

test('IFSC lookup goes through n8n http helper', async () => {
  const [r] = await run([{ operation: 'lookupIfsc', ifsc: 'HDFC0000001' }], { httpBody: { IFSC: 'HDFC0000001', BANK: 'HDFC Bank', BRANCH: 'X', ADDRESS: '', CITY: '', DISTRICT: '', STATE: '' } });
  assert.equal(r.json.found, true);
  assert.equal(r.json.bank, 'HDFC Bank');
  const [nf] = await run([{ operation: 'lookupIfsc', ifsc: 'HDFC0000001' }], { httpStatus: 404, httpBody: 'Not Found' });
  assert.equal(nf.json.found, false);
});

test('errors: thrown normally, returned with continueOnFail', async () => {
  await assert.rejects(run([{ operation: 'upiLink', vpa: 'bad', qr: false }]));
  const [r] = await run([{ operation: 'upiLink', vpa: 'bad', qr: false }], { continueOnFail: true });
  assert.match(r.json.error, /Invalid UPI ID/);
});
