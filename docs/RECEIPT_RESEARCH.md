# Receipt template notes

The three receipt components in `src/components/billing/ReceiptTemplates.tsx` are the shared preview and print source:

- `thermal`: narrow 80 mm receipt (`thermal80`).
- `invoice`: letterhead-style invoice (`a5` or `a4`).
- `fullpage`: detailed full-page receipt (`a4`).

`Receipt Settings` stores the active template, permitted paper formats, terms, patient instructions, thank-you text, and signature labels in `lab_receipt_settings`. The UI previews use fixed fictional values; completed bills supply the invoice data returned by the atomic billing RPC. Protected lab identity is loaded from the lab record, not from the receipt settings form.

The browser print dialog cannot reliably apply a per-element paper size, so `printReceipt` inserts an `@page` rule for the selected, allow-listed format and removes it after printing. Check print output in the target browsers and printers before deployment; no physical-printer compatibility tests have been run in this repository.

The LabCore mark at `/brand/logo-mark-dark.svg` is used when a lab has no configured logo. The receipt stylesheet places it on a navy tile so its white mark remains visible on paper.
