import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidGstin, rupeesInWords } from 'bharatkit';

test('ESM entry point works', () => {
  assert.equal(isValidGstin('27AAPFU0939F1ZV'), true);
  assert.equal(rupeesInWords(1), 'Rupees One Only');
});
