# Contributing

Thanks for helping. Good first contributions:

- New helpers Indian businesses need (HSN/SAC lookup, e-invoice IRN QR parsing, Aadhaar-masking, TAN/CIN/Udyam validation).
- Hindi and Marathi output for `rupeesInWords`.
- More n8n operations.

Rules:

1. Add tests for every change (`npm test` must pass).
2. Keep `bharatkit` small: add a runtime dependency only when there is no reasonable way around it.
3. Never commit real personal data (real PANs, Aadhaar numbers, phone numbers). Use made-up or published sample values.
