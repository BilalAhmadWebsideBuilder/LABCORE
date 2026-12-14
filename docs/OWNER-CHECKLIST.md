# 15-minute owner verification checklist

Complete this after Supabase keys and SQL migrations are active.

1. Login with the Lab Admin, Receptionist, Technician, Accountant, Pathologist, and Developer accounts. Confirm each role reaches only its allowed pages.
2. Open Test Billing. Search for CBC, LFT, and Urine RE; add quantities 2, 1, and 1. The cart must keep the footer visible and scroll inside the card.
3. Register a new inline patient with address, email, category, referring doctor, and clinical information. Confirm the patient appears in Patients.
4. Apply an allowed discount as Lab Admin, pay half, and complete the bill. Confirm status is `Partially Paid`, the balance is correct, and the receipt opens.
5. Preview and print all allowed receipt formats. Confirm each receipt uses the protected lab name/address/logo and configured footer.
6. Open Invoice History and confirm the invoice, paid amount, balance, date, and print/payment actions.
7. Open Patients and confirm the inline patient, age/gender, balance, history, and receive-payment form.
8. Open Samples. Confirm short codes, compact cards, a technician filter, and forward-only buttons. Reject only through the rejection dialog with a reason.
9. Enter, verify, and publish a report. Confirm status changes are reflected in Reports.
10. Open Reagent Stock. Receive stock and confirm receive/adjust movements. The low/out badge and bell alert must update.
11. Open Settings as Lab Admin. Identity fields must be read-only. Change receipt template, allowed formats, terms, instructions, thank-you, and signatory fields.
12. Open the platform console as Developer. Confirm only Developer can edit lab identity and logo.
13. Open Manage Users. Confirm email/status columns and the View/Add/Edit/Delete/Manage permission matrix. Test that a view-only user cannot add or edit and that price changes require `prices.edit`.
14. Load demo data twice. Confirm no duplicates, 6 departments, 43 tests, 14 patients, 10 reagents, 40 invoices, mixed samples/reports, and a stock/bell alert.
15. Add a real patient and invoice, then remove demo data. Confirm only tagged demo records disappear and real records remain.
