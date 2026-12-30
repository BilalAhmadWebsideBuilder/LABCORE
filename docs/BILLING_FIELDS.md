# Billing field contract

`createLabInvoice` accepts a patient ID (or inline patient details), one or more service IDs with quantities, discount and reason, initial payment, payment method, and an optional referring doctor ID.

The client does not submit authoritative prices, departments, invoice totals, or invoice numbers. `complete_lab_invoice` reloads the service catalog and protected lab settings, computes amounts and payment status in one database transaction, creates invoice items with departments, and issues one sample for each requested test unit. Its returned receipt is the source for preview and print data.

Receipt values are grouped as:

- `lab`: protected lab name, address, city, phone, email, and logo.
- `invoice`: invoice number, issue time, payment method, status, and cashier.
- `patient`: lab patient code, demographics, contact details, registration category, and referring doctor.
- `items`: service name, department, quantity, unit price, and report ETA.
- `totals`: subtotal, authorized discount, final total, amount paid, and remaining balance.
- `footer`: configured terms, instructions, thank-you text, and signature fields.

The new fields and transaction behavior are introduced by `202612100021_complete_billing.sql`; confirm that migration and its focused database tests pass before using the flow against a deployed database.
