# ScholarCare Pay — Full-Stack CBE & Open Payments Prototype

A two-way, non-custodial **Open Payments & Interledger (ILP)** full-stack prototype built for the **Jimma University Open Payments & Digital Financial Inclusion Hackathon** by **Muaz Tahir Aliyi**.

## Architecture & Repository Structure

* **server.py** — Python REST API + Open Payments bridge + Static Server
* **schema.sql** — Relational SQLite/PostgreSQL schema & seed data
* **scholarcare.db** — Live local SQLite ledger (auto-generated on startup)
* **index.html** — Mobile CBE Banking & Open Payments UI
* **style.css** — Mobile-first responsive styling
* **app.js** — Frontend wired to live `/api/*` endpoints
* **docs/CLINIC_AND_COMPLIANCE.md** — Hospital triage workflow, POS terminal spec & NBE sandbox rules
* **README.md** — Full-stack documentation

## Key Capabilities

* **Outbound Scholarship & University Fees (ETB to USD):** Real-time FX quote calculation (`POST /api/quote`), single-use GNAP bank PIN consent, and atomic SQLite debit (`POST /api/settle`).
* **Inbound Hospital Lab & Family Remittance (USD to ETB & Local CBE):** Payment Pointer (`$wallet.cbe.et/muaz.tahir`) & QR code receive screen with instant incoming credit (`POST /api/receive`).
* **Persistent CBE Statement & Anti-Fraud Receipts:** Every transaction writes an immutable audit row to `scholarcare.db` and generates an animated `PAID` receipt.

## Run Locally

1. Clone the repository: `git clone https://github.com/MuazTahir898/scholarcare-pay.git`
2. Open the folder: `cd scholarcare-pay`
3. Start the server: `python3 server.py`
4. Open `http://localhost:8080` in your browser (use demo PIN `1234` to authorize transfers).

---

## Live Hosted Demo
* **Public App URL:** https://scholarcare-pay.onrender.com
* **Demo GNAP Authorization PIN:** `1234`
* **Multi-User Testing:** Open the live URL on any two smartphones over mobile data, tap **Switch User** on the second phone to customize the receiver's name and Payment Pointer, and execute a live `ETB → USD` or local hospital transfer.

## AI Tools Disclosure
In accordance with hackathon submission guidelines, AI assistance (Gemini) was used during development for architectural brainstorming around Open Payments / GNAP specifications, debugging SQLite and Python `http.server` deployment configurations, and structuring documentation. All system design decisions, integration logic, testing, and pitch preparation were authored and verified by the team.
