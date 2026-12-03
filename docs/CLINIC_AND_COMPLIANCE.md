# ScholarCare Pay — Healthcare Workflow, Terminal Spec & NBE Sandbox Model

## 1. Hospital Triage & Laboratory Billing Flow (Medicine & Medical Lab)
- **Triage Priority:** Emergency diagnostic orders (CBC, blood film, emergency ultrasound, IV fluids) generate an Open Payments `incoming-payment` invoice tied to `$wallet.cbe.et/ju-hospital-lab`.
- **Zero Screenshot Verification:** Cashier dashboards listen to the `incoming_payment.completed` webhook, turning the patient's lab slip green automatically within 6 seconds.

## 2. Clinic Counter POS / QR Terminal Spec (Biomedical Engineering)
- **Hardware:** Low-power Android tablet or ESP32 e-ink QR display at the hospital cashier window displaying dynamic Open Payments QR codes per invoice ID.
- **Sample Barcode Link:** Lab requisition barcode maps directly to `invoice_id` in the SQLite/PostgreSQL ledger.

## 3. FX Compliance & NBE Regulatory Sandbox Model (Management)
- **Non-Custodial Architecture:** ScholarCare Pay never holds user ETB or USD; CBE remains the sole licensed custodian and Identity Provider (GNAP PIN authorization).
- **Student FX Cap:** Outbound `ETB -> USD` scholarship application fees are capped at $150 USD per verified university Payment Pointer under NBE Regulatory Sandbox Directive No. FS/01/2026.
