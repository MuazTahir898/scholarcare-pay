let currentMode = 'scholarship';
let currentQuote = {};
const FX_RATE = 128.50;

function logStep(title, obj) {
  const box = document.getElementById('protocol-log');
  const time = new Date().toLocaleTimeString();
  box.textContent += `\n[${time}] ${title}\n${JSON.stringify(obj, null, 2)}\n`;
  box.scrollTop = box.scrollHeight;
}

function switchMode(mode) {
  currentMode = mode;
  document.getElementById('tab-scholarship').classList.toggle('active', mode === 'scholarship');
  document.getElementById('tab-health').classList.toggle('active', mode === 'health');
  resetDemo();

  if (mode === 'scholarship') {
    document.getElementById('form-title').textContent = 'Step 1: Foreign University Scholarship Fee';
    document.getElementById('sender-pointer').textContent = '$wallet.cbe.et/muaz.tahir';
    document.getElementById('receiver-pointer').textContent = '$wallet.global-uni.edu/scholarship-fees';
    document.getElementById('amount-label').textContent = 'University Application Fee (USD)';
    document.getElementById('amount-input').value = 50;
  } else {
    document.getElementById('form-title').textContent = 'Step 1: Urgent Hospital Lab & Medical Bill';
    document.getElementById('sender-pointer').textContent = '$wallet.diaspora-fsp.org/family.sender';
    document.getElementById('receiver-pointer').textContent = '$wallet.cbe.et/ju-hospital-lab';
    document.getElementById('amount-label').textContent = 'Hospital Lab Invoice Amount (ETB)';
    document.getElementById('amount-input').value = 2570;
  }
}

function createInvoiceAndQuote() {
  const amt = parseFloat(document.getElementById('amount-input').value);
  if (!amt || amt <= 0) return alert('Please enter a valid amount.');
  const bank = document.getElementById('bank-select').value;
  document.getElementById('protocol-log').textContent = '';

  if (currentMode === 'scholarship') {
    const receiveMinor = Math.round(amt * 100);
    const baseEtb = amt * FX_RATE;
    const feeEtb = +(baseEtb * 0.004).toFixed(2);
    const totalDebitEtb = +(baseEtb + feeEtb).toFixed(2);

    currentQuote = {
      receiveText: `${amt.toFixed(2)} USD`,
      debitText: `${totalDebitEtb.toLocaleString()} ETB`,
      feeText: `${feeEtb.toFixed(2)} ETB`,
      bank
    };

    logStep('1. POST /incoming-payments (University RS)', {
      walletAddress: '$wallet.global-uni.edu/scholarship-fees',
      incomingAmount: { value: receiveMinor, assetCode: 'USD', assetScale: 2 }
    });

    logStep(`2. POST /quotes (${bank} Adapter RS)`, {
      debitAmount: { value: Math.round(totalDebitEtb * 100), assetCode: 'ETB', assetScale: 2 },
      receiveAmount: { value: receiveMinor, assetCode: 'USD', assetScale: 2 },
      fxRate: `1 USD = ${FX_RATE} ETB`
    });
  } else {
    const receiveMinor = Math.round(amt * 100);
    const baseUsd = amt / FX_RATE;
    const feeUsd = +(baseUsd * 0.004).toFixed(2);
    const totalDebitUsd = +(baseUsd + feeUsd).toFixed(2);

    currentQuote = {
      receiveText: `${amt.toLocaleString()} ETB`,
      debitText: `${totalDebitUsd.toFixed(2)} USD`,
      feeText: `${feeUsd.toFixed(2)} USD`,
      bank
    };

    logStep('1. POST /incoming-payments (JU Hospital Lab RS)', {
      walletAddress: '$wallet.cbe.et/ju-hospital-lab',
      incomingAmount: { value: receiveMinor, assetCode: 'ETB', assetScale: 2 }
    });

    logStep('2. POST /quotes (Sender Global FSP RS)', {
      debitAmount: { value: Math.round(totalDebitUsd * 100), assetCode: 'USD', assetScale: 2 },
      receiveAmount: { value: receiveMinor, assetCode: 'ETB', assetScale: 2 },
      fxRate: `1 USD = ${FX_RATE} ETB`
    });
  }

  document.getElementById('q-receive').textContent = currentQuote.receiveText;
  document.getElementById('q-rate').textContent = `1 USD = ${FX_RATE} ETB`;
  document.getElementById('q-fee').textContent = currentQuote.feeText;
  document.getElementById('q-debit').textContent = currentQuote.debitText;
  document.getElementById('quote-box').classList.remove('hidden');
  document.getElementById('receipt-box').style.display = 'none';
}

function openConsentModal() {
  document.getElementById('idp-title').textContent =
    currentMode === 'scholarship'
      ? `${currentQuote.bank} Identity Provider (IdP) — GNAP Consent`
      : 'Sender FSP Identity Provider (IdP) — GNAP Consent';
  document.getElementById('idp-desc').innerHTML =
    `Authorize single-use debit of <strong>${currentQuote.debitText}</strong> to settle <strong>${currentQuote.receiveText}</strong>. ScholarCare Pay never holds your money.`;
  document.getElementById('pin-input').value = '';
  document.getElementById('consent-modal').style.display = 'flex';
}

function closeConsentModal() {
  document.getElementById('consent-modal').style.display = 'none';
}

function authorizeAndSettle() {
  const pin = document.getElementById('pin-input').value;
  if (pin.length < 4) return alert('Enter any 4-digit PIN (e.g., 1234) for demo.');
  closeConsentModal();

  const txId = 'SCP-' + Math.floor(100000 + Math.random() * 900000);

  logStep('3. GNAP Interactive Consent & POST /outgoing-payments', {
    grantState: 'APPROVED_BY_IDP',
    outgoingPaymentId: txId,
    settlementProtocol: 'ILP STREAM (SHA-256 Prepare/Fulfill)'
  });

  logStep('4. Rafiki Webhook -> incoming_payment.completed', {
    event: 'incoming_payment.completed',
    reference: txId,
    settledAmount: currentQuote.receiveText,
    status: 'COMPLETED'
  });

  document.getElementById('quote-box').classList.add('hidden');
  document.getElementById('receipt-msg').textContent =
    currentMode === 'scholarship'
      ? `Paid ${currentQuote.receiveText} to Foreign University using ${currentQuote.debitText} from your ${currentQuote.bank} account.`
      : `Hospital Lab Invoice (${currentQuote.receiveText}) paid instantly! Cashier notified via Rafiki webhook.`;
  document.getElementById('receipt-ref').textContent = `Ref: ${txId} | Status: COMPLETED`;
  document.getElementById('receipt-box').style.display = 'block';
}

function resetDemo() {
  document.getElementById('quote-box').classList.add('hidden');
  document.getElementById('receipt-box').style.display = 'none';
  document.getElementById('protocol-log').textContent = 'Ready. Select a use case and tap "Get Live FX Quote"...';
}

