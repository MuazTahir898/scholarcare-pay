# ScholarCare Pay

A two-way, non-custodial **Open Payments & Interledger (ILP)** mobile prototype connecting Ethiopian local bank accounts (ETB) with foreign universities and local hospital billing systems (USD $\leftrightarrow$ ETB).

Built for the **Jimma University Open Payments & Digital Financial Inclusion Hackathon** by **Muaz Tahir Aliyi**.

---

## Live Demo
* **GitHub Repository:** [github.com/MuazTahir898/scholarcare-pay](https://github.com/MuazTahir898/scholarcare-pay)
* **GitHub Pages (once enabled):** `https://muaztahir898.github.io/scholarcare-pay/`

---

## Core Use Cases

1. **Outbound Foreign University Scholarship & Application Fees (`ETB → USD`)**
   * Enables Ethiopian students holding only local Birr (ETB) bank accounts (CBE, Awash, Dashen) to pay $30–$100 USD foreign university scholarship, admission, or exam fees without needing an international dollar card.
2. **Inbound Urgent Hospital Lab Billing & Family Medical Support (`USD → ETB`)**
   * Enables instant QR/Payment Pointer settlement for urgent diagnostic lab tests and medications at Jimma University clinics, eliminating manual SMS screenshot verification and multi-day remittance delays.

---

## How the Open Payments Flow Works

1. **Incoming Payment (`POST /incoming-payments`):** The receiver (foreign university or hospital lab) creates an invoice in their local asset (`USD` or `ETB`) via standardized Payment Pointers (`$wallet.global-uni.edu/scholarship-fees`, `$wallet.cbe.et/ju-hospital-lab`).
2. **Live FX Quote (`POST /quotes`):** Locks a transparent exchange rate and micro-fee (`0.4%`) so both parties see exact debit and receive amounts upfront.
3. **GNAP Interactive Consent:** The sender approves the single-use payment directly on their own bank's Identity Provider (IdP) PIN screen—**ScholarCare Pay never holds or custodies user funds** (aligned with NBE Regulatory Sandbox Directive No. FS/01/2026).
4. **Instant ILP Settlement & Rafiki Webhook (`POST /outgoing-payments`):** Interledger STREAM settles the cross-currency payment in under 6 seconds and triggers an `incoming_payment.completed` webhook receipt.

---

## Project Structure

```text
scholarcare-pay/
├── index.html   # Mobile-first UI for Scholarship (ETB -> USD) & Hospital (USD -> ETB) flows
├── style.css    # Responsive mobile styling
├── app.js       # Open Payments 3-resource lifecycle, FX quotes, GNAP modal & protocol logger
└── README.md    # Project documentation
