PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
    user_id INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name TEXT NOT NULL,
    phone_number TEXT UNIQUE NOT NULL,
    role TEXT CHECK (role IN ('STUDENT', 'PATIENT', 'CASHIER', 'DIASPORA_SENDER')),
    cbe_account_number TEXT UNIQUE NOT NULL,
    payment_pointer TEXT UNIQUE NOT NULL,
    balance_etb REAL NOT NULL DEFAULT 0.00,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS merchants (
    merchant_id INTEGER PRIMARY KEY AUTOINCREMENT,
    institution_name TEXT NOT NULL,
    category TEXT CHECK (category IN ('FOREIGN_UNIVERSITY', 'HOSPITAL_LAB', 'CBE_PEER')),
    country_code TEXT NOT NULL,
    currency_code TEXT NOT NULL,
    payment_pointer TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS quotes (
    quote_id TEXT PRIMARY KEY,
    tx_type TEXT NOT NULL,
    sender_pointer TEXT NOT NULL,
    receiver_pointer TEXT NOT NULL,
    receive_amount REAL NOT NULL,
    receive_currency TEXT NOT NULL,
    debit_amount_etb REAL NOT NULL,
    fee_etb REAL NOT NULL,
    fx_rate REAL NOT NULL,
    note TEXT,
    status TEXT DEFAULT 'QUOTED',
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS transactions (
    tx_reference TEXT PRIMARY KEY,
    direction TEXT CHECK (direction IN ('DEBIT', 'CREDIT')),
    title TEXT NOT NULL,
    counterparty TEXT NOT NULL,
    amount_etb REAL NOT NULL,
    foreign_info TEXT NOT NULL,
    gnap_grant_id TEXT NOT NULL,
    webhook_event TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO users (user_id, full_name, phone_number, role, cbe_account_number, payment_pointer, balance_etb)
VALUES
(1, 'Muaz Tahir Aliyi', '+251923632598', 'STUDENT', '1000482917463', '$wallet.cbe.et/muaz.tahir', 25000.00),
(2, 'JU Specialized Hospital Lab', '+251911000001', 'CASHIER', '1000112233445', '$wallet.cbe.et/ju-hospital-lab', 150000.00);

INSERT OR IGNORE INTO merchants (merchant_id, institution_name, category, country_code, currency_code, payment_pointer)
VALUES
(1, 'Global University Scholarship Portal', 'FOREIGN_UNIVERSITY', 'US', 'USD', '$wallet.global-uni.edu/scholarship-fees'),
(2, 'Erasmus Mundus Application Portal', 'FOREIGN_UNIVERSITY', 'EU', 'USD', '$wallet.erasmus-eu.org/apply'),
(3, 'Jimma University Hospital Lab', 'HOSPITAL_LAB', 'ET', 'ETB', '$wallet.cbe.et/ju-hospital-lab');

INSERT OR IGNORE INTO transactions (tx_reference, direction, title, counterparty, amount_etb, foreign_info, gnap_grant_id, webhook_event)
VALUES
('FT2633700192', 'CREDIT', 'Opening CBE Student Account Deposit', 'CBE Jimma Main Branch', 25000.00, 'Local ETB', 'GRANT-INIT-001', 'deposit.completed');
