let appState = { user: null, transactions: [], fxRate: 128.50 };
let hideBalance = false;
let currentQuote = null;

function logProtocol(step, payload) {
  const box = document.getElementById('protocol-log');
  const ts = new Date().toLocaleTimeString();
  box.textContent += `\n[${ts}] ${step}\n${JSON.stringify(payload, null, 2)}\n`;
  box.scrollTop = box.scrollHeight;
}

async function loadAccount() {
  const res = await fetch('/api/account');
  appState = await res.json();
  renderBalance();
  renderHistory();
}

function renderBalance() {
  if (!appState.user) return;
  const el = document.getElementById('etb-balance');
  const btn = document.getElementById('toggle-bal-btn');
  if (hideBalance) {
    el.textContent = '•••••••• ETB';
    btn.textContent = 'Show';
  } else {
    el.textContent = `${Number(appState.user.balance_etb).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
    btn.textContent = 'Hide';
  }
}

function toggleBalance() {
  hideBalance = !hideBalance;
  renderBalance();
}

function copyPointer() {
  if (navigator.clipboard) navigator.clipboard.writeText('$wallet.cbe.et/muaz.tahir');
  alert('Copied Payment Pointer: $wallet.cbe.et/muaz.tahir');
}

function showTab(tabName) {
  ['send', 'receive', 'history', 'logs'].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== tabName);
    document.getElementById(`nav-${t}`).classList.toggle('active', t === tabName);
  });
}

function handleTypeChange() {
  const type = document.getElementById('tx-type').value;
  document.getElementById('quote-panel').classList.add('hidden');

  if (type === 'scholarship') {
    document.getElementById('dest-label').textContent = 'University Payment Pointer';
    document.getElementById('dest-input').value = '$wallet.global-uni.edu/scholarship-fees';
    document.getElementById('amt-label').textContent = 'Scholarship / Application Fee (USD)';
    document.getElementById('amt-input').value = 50;
    document.getElementById('note-input').value = 'Foreign University Scholarship Application Fee';
  } else if (type === 'hospital') {
    document.getElementById('dest-label').textContent = 'Hospital Lab / Clinic Payment Pointer';
    document.getElementById('dest-input').value = '$wallet.cbe.et/ju-hospital-lab';
    document.getElementById('amt-label').textContent = 'Hospital Lab Bill (ETB)';
    document.getElementById('amt-input').value = 850;
    document.getElementById('note-input').value = 'JU Clinic Diagnostic Lab Invoice';
  } else {
    document.getElementById('dest-label').textContent = 'CBE Account Number or Phone Number';
    document.getElementById('dest-input').value = '1000391827451';
    document.getElementById('amt-label').textContent = 'Transfer Amount (ETB)';
    document.getElementById('amt-input').value = 1200;
    document.getElementById('note-input').value = 'CBE Peer Transfer';
  }
}

function applyBeneficiary() {
  const val = document.getElementById('beneficiary-select').value;
  if (!val) return;
  if (val === 'uni_usa') {
    document.getElementById('tx-type').value = 'scholarship';
    handleTypeChange();
    document.getElementById('dest-input').value = '$wallet.global-uni.edu/fees';
  } else if (val === 'uni_eu') {
    document.getElementById('tx-type').value = 'scholarship';
    handleTypeChange();
    document.getElementById('dest-input').value = '$wallet.erasmus-eu.org/apply';
  } else if (val === 'ju_lab') {
    document.getElementById('tx-type').value = 'hospital';
    handleTypeChange();
  } else if (val === 'adil') {
    document.getElementById('tx-type').value = 'cbe_transfer';
    handleTypeChange();
    document.getElementById('dest-input').value = '1000391827451 (Adil Abde)';
  }
}

async function prepareQuote() {
  const txType = document.getElementById('tx-type').value;
  const dest = document.getElementById('dest-input').value.trim();
  const amount = parseFloat(document.getElementById('amt-input').value);
  const note = document.getElementById('note-input').value.trim();

  const res = await fetch('/api/quote', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ txType, dest, amount, note })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  currentQuote = data;
  document.getElementById('q-get').textContent = `${data.receiveAmount.toFixed(2)} ${data.receiveCurrency}`;
  document.getElementById('q-fx').textContent =
    data.receiveCurrency === 'USD' ? `1 USD = ${data.fxRate.toFixed(2)} ETB` : '1 ETB = 1.00 ETB (Local CBE)';
  document.getElementById('q-fee').textContent = `${data.feeEtb.toFixed(2)} ETB`;
  document.getElementById('q-total').textContent = `${data.debitAmountEtb.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB`;
  document.getElementById('quote-panel').classList.remove('hidden');

  logProtocol('POST /api/quote -> SQLite quotes table', data);
}

function openPinModal() {
  if (!currentQuote) return;
  document.getElementById('modal-summary').innerHTML =
    `Debit <strong>${currentQuote.debitAmountEtb.toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</strong> from CBE A/C 1000482917463 to settle <strong>${currentQuote.receiveAmount.toFixed(2)} ${currentQuote.receiveCurrency}</strong> for <strong>${currentQuote.receiverPointer}</strong>.`;
  document.getElementById('pin-field').value = '';
  document.getElementById('pin-modal').style.display = 'flex';
}

function closePinModal() {
  document.getElementById('pin-modal').style.display = 'none';
}

async function executeTransfer() {
  const pin = document.getElementById('pin-field').value;
  const res = await fetch('/api/settle', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quoteId: currentQuote.quoteId, pin })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  closePinModal();
  document.getElementById('quote-panel').classList.add('hidden');
  await loadAccount();

  logProtocol('POST /api/settle -> Atomic SQLite Debit + Rafiki Outgoing Payment', data);
  showReceipt(data.txReference, 'DEBIT', data.counterparty, data.settledDisplay, data.foreignInfo, data.timestamp, data.newBalanceEtb);
  currentQuote = null;
}

async function simulateIncomingMoney() {
  const source = document.getElementById('recv-source').value;
  const amount = parseFloat(document.getElementById('recv-amt').value);
  const note = document.getElementById('recv-note').value.trim();

  const res = await fetch('/api/receive', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ source, amount, note })
  });
  const data = await res.json();
  if (!res.ok) return alert(data.error);

  await loadAccount();
  logProtocol('POST /api/receive -> SQLite Credit + Rafiki Incoming Webhook', data);
  showReceipt(data.txReference, 'CREDIT', 'CBE A/C 1000482917463 (You)', `+${data.creditedEtb.toFixed(2)} ETB`, data.foreignInfo, data.timestamp, data.newBalanceEtb);
}

async function resetAccountData() {
  if (!confirm('Reset SQLite database back to 25,000.00 ETB?')) return;
  await fetch('/api/reset', { method: 'POST' });
  document.getElementById('quote-panel').classList.add('hidden');
  await loadAccount();
  logProtocol('POST /api/reset -> SQLite database re-seeded', { balanceEtb: 25000.00 });
}

function showReceipt(id, direction, party, settledAmt, secondaryInfo, date, newBal) {
  document.getElementById('receipt-details').innerHTML = `
    <div><strong>Reference ID:</strong> ${id}</div>
    <div><strong>Direction:</strong> ${direction === 'DEBIT' ? 'Outgoing Payment' : 'Incoming Deposit'}</div>
    <div><strong>Counterparty:</strong> ${party}</div>
    <div><strong>Settled Amount:</strong> ${settledAmt}</div>
    <div><strong>FX / Settlement:</strong> ${secondaryInfo}</div>
    <div><strong>Timestamp:</strong> ${date}</div>
    <div><strong>New CBE Balance:</strong> ${Number(newBal).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB</div>
  `;
  document.getElementById('receipt-modal').style.display = 'flex';
}

function closeReceiptModal() {
  document.getElementById('receipt-modal').style.display = 'none';
}

function renderHistory() {
  const list = document.getElementById('tx-list');
  list.innerHTML = appState.transactions.map(tx => `
    <div class="tx-item">
      <div>
        <div class="tx-title">${tx.title}</div>
        <div class="tx-meta">${tx.counterparty} &bull; ${tx.tx_reference}</div>
        <div class="tx-meta">${tx.created_at} &bull; ${tx.foreign_info}</div>
      </div>
      <div class="tx-amt ${tx.direction === 'DEBIT' ? 'tx-debit' : 'tx-credit'}">
        ${tx.direction === 'DEBIT' ? '-' : '+'}${Number(tx.amount_etb).toLocaleString('en-US', { minimumFractionDigits: 2 })} ETB
      </div>
    </div>
  `).join('');
}

document.getElementById('recv-source').addEventListener('change', function () {
  document.getElementById('recv-amt-label').textContent =
    this.value === 'remittance' ? 'Amount Sent by Sender (USD)' : 'Amount Sent by CBE User (ETB)';
});

loadAccount();

function handleProviderChange() {
  const provider = document.getElementById('provider-select').value;
  const chip = document.querySelector('.pointer-chip');
  const label = document.querySelector('.acct-label');
  const map = {
    cbe: { label: 'CBE Saving • 1000482917463', ptr: '$wallet.cbe.et/muaz.tahir' },
    cbebirr: { label: 'CBE Birr • 0923632598', ptr: '$wallet.cbebirr.et/0923632598' },
    telebirr: { label: 'Telebirr • 0923632598', ptr: '$wallet.telebirr.et/0923632598' },
    awash: { label: 'Awash Bank • 0132089412700', ptr: '$wallet.awashbank.et/muaz.tahir' }
  };
  const selected = map[provider];
  if (label) label.textContent = selected.label;
  if (chip) chip.innerHTML = `${selected.ptr} &#128203;`;
  logProtocol('PROVIDER_SWITCHED', { provider: provider.toUpperCase(), paymentPointer: selected.ptr });
}

let currentRole = 'student';
function toggleDemoRole() {
  const btn = document.getElementById('role-btn');
  const nameEl = document.querySelector('.acct-name') || document.querySelectorAll('.card-header div')[2];
  const acctEl = document.querySelector('.acct-label');
  const chipEl = document.querySelector('.pointer-chip');
  if (currentRole === 'student') {
    currentRole = 'receiver';
    if (btn) btn.textContent = 'Role: Hospital Cashier (Phone B)';
    if (acctEl) acctEl.textContent = 'CBE Merchant • 1000998877665';
    if (chipEl) chipEl.innerHTML = '$wallet.cbe.et/ju.hospital &#128203;';
    document.querySelectorAll('*').forEach(el => {
      if (el.children.length === 0 && el.textContent.trim() === 'Muaz Tahir Aliyi') {
        el.textContent = 'JU Hospital Lab Cashier';
      }
    });
  } else {
    location.reload();
  }
}

function applyCustomProfile() {
  const saved = localStorage.getItem('scholarcare_user');
  if (!saved) return;
  const user = JSON.parse(saved);
  document.querySelectorAll('*').forEach(el => {
    if (el.children.length === 0 && el.textContent.trim() === 'Muaz Tahir Aliyi') {
      el.textContent = user.name;
    }
  });
  const acctEl = document.querySelector('.acct-label');
  const chipEl = document.querySelector('.pointer-chip');
  if (acctEl) acctEl.textContent = `CBE Saving • ${user.account}`;
  if (chipEl) chipEl.innerHTML = `${user.pointer} &#128203;`;
}

function openAccountSetup() {
  const name = prompt('Enter your Full Name (e.g., Chara Tolosa):');
  if (!name || !name.trim()) return;
  const account = prompt('Enter your Account or Phone Number:', '1000' + Math.floor(100000000 + Math.random() * 900000000));
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '.');
  const pointer = `$wallet.cbe.et/${slug}`;
  localStorage.setItem('scholarcare_user', JSON.stringify({
    name: name.trim(),
    account: (account || '1000482917463').trim(),
    pointer
  }));
  applyCustomProfile();
  if (typeof logProtocol === 'function') {
    logProtocol('ACCOUNT_OPENED', { holder: name.trim(), paymentPointer: pointer });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setTimeout(applyCustomProfile, 150);
});


// === INDEPENDENT MULTI-PHONE PROFILE & BALANCE MANAGER ===
const DEMO_PROFILES = {
  student: {
    name: "Muaz Tahir Aliyi",
    account: "1000482917463",
    phone: "0923632598",
    slug: "muaz.tahir",
    balance: 22378.60,
    labelPrefix: "CBE Saving"
  },
  receiver: {
    name: "JU Hospital Lab Cashier",
    account: "1000998877665",
    phone: "0471112233",
    slug: "ju.hospital",
    balance: 145000.00,
    labelPrefix: "CBE Merchant"
  }
};

function getActiveProfile() {
  const custom = JSON.parse(localStorage.getItem("scholarcare_custom_profile") || "null");
  if (custom) return custom;
  const role = localStorage.getItem("scholarcare_role") || "student";
  return DEMO_PROFILES[role] || DEMO_PROFILES.student;
}

function renderActiveProfile() {
  const profile = getActiveProfile();
  const role = localStorage.getItem("scholarcare_role") || "student";
  const isCustom = Boolean(localStorage.getItem("scholarcare_custom_profile"));
  const storedBal = localStorage.getItem(`scholarcare_bal_${role}`);
  const displayBal = (!isCustom && storedBal !== null) ? parseFloat(storedBal) : profile.balance;

  const acctEl = document.querySelector(".acct-label");
  if (acctEl) acctEl.textContent = `${profile.labelPrefix} • ${profile.account}`;

  document.querySelectorAll("*").forEach(el => {
    if (el.children.length === 0) {
      const txt = el.textContent.trim();
      if (txt === "Muaz Tahir Aliyi" || txt === "JU Hospital Lab Cashier" || el.dataset.holderName === "true") {
        el.textContent = profile.name;
        el.dataset.holderName = "true";
      }
      if (txt.includes("$wallet.cbe.et/muaz.tahir") || txt.includes("$wallet.cbe.et/ju.hospital") || el.dataset.pointerNode === "true") {
        el.textContent = `$wallet.cbe.et/${profile.slug}`;
        el.dataset.pointerNode = "true";
      }
    }
  });

  const chipEl = document.querySelector(".pointer-chip");
  if (chipEl) chipEl.innerHTML = `$wallet.cbe.et/${profile.slug} &#128203;`;

  const balEl = document.querySelector(".balance-amount") || Array.from(document.querySelectorAll("*")).find(
    el => el.children.length === 0 && /[\d,]+\.\d{2}\s*ETB/.test(el.textContent.trim())
  );
  if (balEl) {
    balEl.textContent = `${displayBal.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ETB`;
  }

  const sel = document.getElementById("provider-select");
  if (sel && sel.options.length >= 4) {
    const target0 = `CBE Mobile Banking ($wallet.cbe.et/${profile.slug})`;
    if (sel.options[0].text !== target0) {
      sel.options[0].text = target0;
      sel.options[1].text = `CBE Birr Wallet ($wallet.cbebirr.et/${profile.phone})`;
      sel.options[2].text = `Telebirr SuperApp ($wallet.telebirr.et/${profile.phone})`;
      sel.options[3].text = `Awash Birr / Bank ($wallet.awashbank.et/${profile.slug})`;
    }
  }

  const roleBtn = document.getElementById("role-btn");
  if (roleBtn) {
    roleBtn.textContent = isCustom
      ? `Custom: ${profile.name.split(" ")[0]}`
      : (role === "receiver" ? "Role: Hospital Cashier (Phone B)" : "Role: Student (Phone A)");
  }
}

toggleDemoRole = function() {
  localStorage.removeItem("scholarcare_custom_profile");
  const current = localStorage.getItem("scholarcare_role") || "student";
  const next = current === "student" ? "receiver" : "student";
  localStorage.setItem("scholarcare_role", next);
  renderActiveProfile();
};

openAccountSetup = function() {
  const name = prompt("Enter Account Holder Full Name (e.g., Chara Tolosa):");
  if (!name || !name.trim()) return;
  const phone = prompt("Enter Phone Number (for Telebirr / CBE Birr):", "0911223344");
  const account = prompt("Enter Bank Account Number:", "1000" + Math.floor(100000000 + Math.random() * 900000000));
  const slug = name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".");
  localStorage.setItem("scholarcare_custom_profile", JSON.stringify({
    name: name.trim(),
    account: (account || "1000554433221").trim(),
    phone: (phone || "0911223344").trim(),
    slug,
    balance: 50000.00,
    labelPrefix: "CBE Saving"
  }));
  renderActiveProfile();
};

document.addEventListener("DOMContentLoaded", () => {
  renderActiveProfile();
  setTimeout(renderActiveProfile, 350);
});

// === 3-STEP ONBOARDING, EMAIL ACTIVATION & ROLE WALLET GENERATOR ===
function injectOnboardingModal() {
  if (document.getElementById("sc-onboard-modal")) return;
  const modal = document.createElement("div");
  modal.id = "sc-onboard-modal";
  modal.style.cssText = "position:fixed;inset:0;background:rgba(15,23,42,0.88);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px;overflow-y:auto;";
  modal.innerHTML = `
    <div style="background:#fff;color:#1e293b;width:100%;max-width:410px;border-radius:18px;padding:22px;box-shadow:0 20px 40px rgba(0,0,0,0.35);font-family:system-ui,sans-serif;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
        <div>
          <span style="font-size:11px;font-weight:700;color:#0d9488;text-transform:uppercase;letter-spacing:0.5px;">ScholarCare Open Payments</span>
          <h3 id="ob-title" style="margin:2px 0 0;font-size:18px;color:#311042;">Create Your Wallet (Step 1 of 3)</h3>
        </div>
        <button onclick="closeOnboarding()" style="background:#f1f5f9;border:none;border-radius:50%;width:30px;height:30px;font-weight:bold;cursor:pointer;">✕</button>
      </div>

      <div id="ob-err" style="display:none;background:#fee2e2;color:#b91c1c;padding:8px 12px;border-radius:8px;font-size:12px;margin-bottom:10px;"></div>

      <div id="ob-step-1">
        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">First Name</label>
        <input id="ob-fname" type="text" placeholder="e.g. Muaz" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:10px;" />

        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Last Name</label>
        <input id="ob-lname" type="text" placeholder="e.g. Tahir" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:10px;" />

        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Email Address (for Activation Code)</label>
        <input id="ob-email" type="email" placeholder="name@example.com" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:10px;" />

        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Create Password</label>
        <input id="ob-pass" type="password" placeholder="Minimum 4 characters" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:10px;" />

        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Re-enter Password</label>
        <input id="ob-pass2" type="password" placeholder="Re-enter password" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:14px;" />

        <button id="ob-send-btn" onclick="submitStep1()" style="width:100%;padding:12px;background:#4a154b;color:#fff;border:none;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">Send Email Activation Code →</button>
      </div>

      <div id="ob-step-2" style="display:none;">
        <div id="ob-email-notice" style="background:#f0fdfa;border:1px solid #99f6e4;color:#115e59;padding:10px;border-radius:10px;font-size:12px;margin-bottom:12px;"></div>
        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Enter 6-Digit Activation Code</label>
        <input id="ob-code" type="text" maxlength="6" placeholder="123456" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #cbd5e1;border-radius:10px;font-size:18px;letter-spacing:4px;text-align:center;margin-bottom:14px;" />

        <button onclick="submitStep2()" style="width:100%;padding:12px;background:#0d9488;color:#fff;border:none;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">Verify Email & Continue →</button>
      </div>

      <div id="ob-step-3" style="display:none;">
        <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Select Your Role / Account Type</label>
        <select id="ob-role" onchange="toggleOrgField()" style="width:100%;box-sizing:border-box;padding:11px;border:1px solid #cbd5e1;border-radius:10px;margin-bottom:12px;background:#fff;">
          <option value="student">Student (Scholarship & Tuition Payer)</option>
          <option value="patient">Patient (Medical & Healthcare Payer)</option>
          <option value="hospital">Hospital / Clinic (Healthcare Receiver)</option>
          <option value="university">Foreign University (Global Tuition Receiver)</option>
        </select>

        <div id="ob-org-wrap" style="display:none;margin-bottom:12px;">
          <label id="ob-org-label" style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Organization Name</label>
          <input id="ob-org-name" type="text" placeholder="Enter official institution name" style="width:100%;box-sizing:border-box;padding:10px;border:1px solid #cbd5e1;border-radius:10px;" />
        </div>

        <button onclick="finishWalletGeneration()" style="width:100%;padding:12px;background:#4a154b;color:#fff;border:none;border-radius:12px;font-weight:700;font-size:14px;cursor:pointer;">Generate My Open Payments Wallet ✓</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
}

let pendingUser = {};

function showObError(msg) {
  const err = document.getElementById("ob-err");
  err.textContent = msg;
  err.style.display = msg ? "block" : "none";
}

function openAccountSetup() {
  injectOnboardingModal();
  showObError("");
  document.getElementById("ob-step-1").style.display = "block";
  document.getElementById("ob-step-2").style.display = "none";
  document.getElementById("ob-step-3").style.display = "none";
  document.getElementById("ob-title").textContent = "Create Your Wallet (Step 1 of 3)";
  document.getElementById("sc-onboard-modal").style.display = "flex";
}

function closeOnboarding() {
  const m = document.getElementById("sc-onboard-modal");
  if (m) m.style.display = "none";
}

async function submitStep1() {
  const fname = document.getElementById("ob-fname").value.trim();
  const lname = document.getElementById("ob-lname").value.trim();
  const email = document.getElementById("ob-email").value.trim();
  const pass = document.getElementById("ob-pass").value;
  const pass2 = document.getElementById("ob-pass2").value;

  if (!fname || !lname || !email || !pass) return showObError("Please fill in all fields.");
  if (!email.includes("@")) return showObError("Please enter a valid email address.");
  if (pass.length < 4) return showObError("Password must be at least 4 characters.");
  if (pass !== pass2) return showObError("Passwords do not match. Please re-enter.");

  showObError("");
  const btn = document.getElementById("ob-send-btn");
  btn.textContent = "Sending Activation Code...";
  btn.disabled = true;

  try {
    const res = await fetch("/api/send-code", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email })
    });
    const data = await res.json();
    pendingUser = { fname, lname, email, pass, serverCode: data.demo_code };
    document.getElementById("ob-step-1").style.display = "none";
    document.getElementById("ob-step-2").style.display = "block";
    document.getElementById("ob-title").textContent = "Verify Email (Step 2 of 3)";
    const notice = document.getElementById("ob-email-notice");
    notice.innerHTML = data.sent_real
      ? `Activation code sent to <b>${email}</b>. Check your inbox.`
      : `Activation code generated for <b>${email}</b>.<br>Demo Inbox Code: <b style="font-size:15px;">${data.demo_code}</b>`;
  } catch (e) {
    showObError("Could not reach server. Check your connection.");
  } finally {
    btn.textContent = "Send Email Activation Code →";
    btn.disabled = false;
  }
}

function submitStep2() {
  const code = document.getElementById("ob-code").value.trim();
  if (!code || code.length < 6) return showObError("Enter the 6-digit activation code.");
  if (pendingUser.serverCode && code !== pendingUser.serverCode) {
    return showObError("Incorrect activation code. Please check and try again.");
  }
  showObError("");
  pendingUser.code = code;
  document.getElementById("ob-step-2").style.display = "none";
  document.getElementById("ob-step-3").style.display = "block";
  document.getElementById("ob-title").textContent = "Role & Wallet Setup (Step 3 of 3)";
}

function toggleOrgField() {
  const role = document.getElementById("ob-role").value;
  const wrap = document.getElementById("ob-org-wrap");
  const label = document.getElementById("ob-org-label");
  const input = document.getElementById("ob-org-name");
  if (role === "hospital") {
    wrap.style.display = "block";
    label.textContent = "Hospital / Clinic Name";
    input.placeholder = "e.g. Jimma University Specialized Hospital";
  } else if (role === "university") {
    wrap.style.display = "block";
    label.textContent = "Foreign University Name";
    input.placeholder = "e.g. University of Toronto / Oxford";
  } else {
    wrap.style.display = "none";
    input.value = "";
  }
}

async function finishWalletGeneration() {
  const role = document.getElementById("ob-role").value;
  const orgName = document.getElementById("ob-org-name").value.trim();
  if ((role === "hospital" || role === "university") && !orgName) {
    return showObError(`Please enter the ${role === "hospital" ? "Hospital" : "Foreign University"} name.`);
  }
  showObError("");

  const fullName = `${pendingUser.fname} ${pendingUser.lname}`;
  const displayName = (role === "hospital" || role === "university") ? `${orgName} (${fullName})` : fullName;
  const slugBase = (role === "hospital" || role === "university") ? orgName : `${pendingUser.fname}.${pendingUser.lname}`;
  const slug = slugBase.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.|\.$/g, "");
  const account = "1000" + Math.floor(100000000 + Math.random() * 900000000);
  const pointer = role === "university" ? `$wallet.global-uni.edu/${slug}` : `$wallet.cbe.et/${slug}`;
  const labelPrefix = role === "hospital" ? "CBE Hospital Merchant" : role === "university" ? "Global Uni USD/ETB" : role === "patient" ? "CBE Patient Health" : "CBE Student Saving";
  const startBalance = (role === "hospital" || role === "university") ? 150000.00 : 35000.00;

  try {
    await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        first_name: pendingUser.fname,
        last_name: pendingUser.lname,
        email: pendingUser.email,
        password: pendingUser.pass,
        code: pendingUser.code,
        role,
        org_name: orgName,
        account_number: account,
        payment_pointer: pointer,
        balance_etb: startBalance
      })
    });
  } catch (e) {}

  localStorage.setItem("scholarcare_custom_profile", JSON.stringify({
    name: displayName,
    account,
    phone: pendingUser.email.split("@")[0],
    slug,
    customPointer: pointer,
    balance: startBalance,
    labelPrefix,
    roleType: role
  }));
  localStorage.setItem("scholarcare_onboarded", "true");
  closeOnboarding();
  if (typeof renderActiveProfile === "function") renderActiveProfile();
  if (typeof logProtocol === "function") {
    logProtocol("WALLET_GENERATED", { holder: displayName, role: role.toUpperCase(), paymentPointer: pointer });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  setTimeout(() => {
    if (!localStorage.getItem("scholarcare_onboarded") && !localStorage.getItem("scholarcare_custom_profile")) {
      openAccountSetup();
    }
  }, 500);
});

function logoutWallet() {
  localStorage.removeItem("scholarcare_custom_profile");
  localStorage.removeItem("scholarcare_onboarded");
  localStorage.removeItem("scholarcare_role");
  if (typeof openAccountSetup === "function") {
    openAccountSetup();
    if (typeof showLoginTab === "function") showLoginTab();
  } else {
    location.reload();
  }
}
