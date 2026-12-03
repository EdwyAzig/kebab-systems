import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public', 'payment-logos');
const providersDir = path.join(root, 'providers');
const methodsDir = path.join(root, 'methods');
fs.mkdirSync(providersDir, { recursive: true });
fs.mkdirSync(methodsDir, { recursive: true });

function mark(bg, label, fg = '#fff', width = 120, height = 40) {
  const safe = label.replace(/&/g, '&amp;');
  const size = safe.length > 10 ? 11 : safe.length > 7 ? 13 : 15;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${safe}">
  <rect width="${width}" height="${height}" rx="8" fill="${bg}"/>
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" fill="${fg}" font-family="Arial, Helvetica, sans-serif" font-size="${size}" font-weight="700">${safe}</text>
</svg>
`;
}

function dual(leftBg, leftLabel, rightBg, rightLabel, leftFg = '#fff', rightFg = '#fff') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" role="img">
  <rect width="58" height="40" rx="8" fill="${leftBg}"/>
  <rect x="62" width="58" height="40" rx="8" fill="${rightBg}"/>
  <text x="29" y="54%" text-anchor="middle" dominant-baseline="middle" fill="${leftFg}" font-family="Arial, Helvetica, sans-serif" font-size="11" font-weight="700">${leftLabel}</text>
  <text x="91" y="54%" text-anchor="middle" dominant-baseline="middle" fill="${rightFg}" font-family="Arial, Helvetica, sans-serif" font-size="10" font-weight="700">${rightLabel}</text>
</svg>
`;
}

const providers = {
  'revolut.svg': mark('#0075EB', 'Revolut'),
  'mollie.svg': mark('#000000', 'mollie', '#fff'),
  'mypos.svg': mark('#1A1A1A', 'myPOS', '#FFD200'),
  'satispay.svg': mark('#F9423A', 'Satispay'),
  'stripe.svg': mark('#635BFF', 'Stripe'),
  'nexi.svg': mark('#0B1F4D', 'Nexi', '#5AC8FA'),
  'viva.svg': mark('#1A1A1A', 'Viva.com', '#FF5A00'),
  'sumup.svg': mark('#000000', 'SumUp', '#00E676'),
  'paypal.svg': mark('#003087', 'PayPal', '#009CDE'),
  'amazon-pay.svg': mark('#232F3E', 'Amazon Pay', '#FF9900'),
  'adyen.svg': mark('#0ABF53', 'Adyen'),
  'fabrick.svg': mark('#003366', 'Fabrick'),
  'scalapay.svg': mark('#1A1A1A', 'Scalapay', '#F7E7CE'),
};

const methods = {
  'cards.svg': dual('#1A1F71', 'VISA', '#EB001B', 'MC', '#fff', '#fff'),
  'apple-pay.svg': mark('#000000', 'Pay', '#fff'),
  'google-pay.svg': mark('#FFFFFF', 'G Pay', '#3C4043'),
  'satispay.svg': mark('#F9423A', 'Satispay'),
  'bancomat-pay.svg': mark('#003399', 'BANCOMAT', '#fff'),
  'paypal.svg': mark('#003087', 'PayPal', '#009CDE'),
  'american-express.svg': mark('#2E77BC', 'Amex'),
  'revolut-pay.svg': mark('#0075EB', 'Rev Pay'),
  'amazon-pay.svg': mark('#232F3E', 'Amazon', '#FF9900'),
  'klarna.svg': mark('#FFB3C7', 'Klarna', '#0A0B09'),
  'paypal-pay-later.svg': mark('#003087', 'Paga a rate', '#fff'),
  'scalapay.svg': mark('#1A1A1A', 'Scalapay', '#F7E7CE'),
  'pay-by-bank.svg': mark('#0F766E', 'Banca'),
  'bank-transfer.svg': mark('#1E3A5F', 'SEPA'),
  'sepa-direct-debit.svg': mark('#334155', 'SEPA DD'),
  'cash.svg': mark('#166534', 'Contanti'),
  'terminal-at-pickup.svg': mark('#374151', 'POS'),
};

// Apple Pay needs the wordmark-style "Pay" with apple-like mark
methods['apple-pay.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" role="img" aria-label="Apple Pay">
  <rect width="120" height="40" rx="8" fill="#000"/>
  <path fill="#fff" d="M28.4 14.2c-.8.9-2.1 1.6-3.3 1.5-.2-1.3.5-2.6 1.2-3.4.8-.9 2.2-1.6 3.3-1.6.1 1.3-.4 2.6-1.2 3.5zm1.2 1.7c-1.8-.1-3.3 1-4.1 1-.9 0-2.2-1-3.6-.9-1.9.1-3.5 1.1-4.5 2.7-1.9 3.3-.5 8.2 1.4 10.9.9 1.3 2 2.8 3.4 2.7 1.4-.1 1.9-.8 3.5-.8s2.1.8 3.6.8c1.5 0 2.4-1.3 3.3-2.6.7-1.1 1.3-2.2 1.7-3.4-3.8-1.4-4.4-6.9-.7-8.6-.9-1.1-2.2-1.8-3.5-1.8h-.5z"/>
  <text x="78" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#fff" font-family="Arial, Helvetica, sans-serif" font-size="16" font-weight="600">Pay</text>
</svg>
`;

methods['cards.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" role="img" aria-label="Visa Mastercard">
  <rect width="120" height="40" rx="8" fill="#F4F6F8"/>
  <text x="28" y="54%" text-anchor="middle" dominant-baseline="middle" fill="#1A1F71" font-family="Arial, Helvetica, sans-serif" font-size="14" font-weight="800" font-style="italic">VISA</text>
  <circle cx="78" cy="20" r="10" fill="#EB001B"/>
  <circle cx="90" cy="20" r="10" fill="#F79E1B" fill-opacity="0.92"/>
</svg>
`;

methods['google-pay.svg'] = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="40" viewBox="0 0 120 40" role="img" aria-label="Google Pay">
  <rect width="120" height="40" rx="8" fill="#fff" stroke="#E5E7EB"/>
  <text x="50%" y="54%" text-anchor="middle" dominant-baseline="middle" font-family="Arial, Helvetica, sans-serif" font-size="15" font-weight="700">
    <tspan fill="#4285F4">G</tspan><tspan fill="#EA4335">o</tspan><tspan fill="#FBBC05">o</tspan><tspan fill="#4285F4">g</tspan><tspan fill="#34A853">l</tspan><tspan fill="#EA4335">e</tspan><tspan fill="#3C4043"> Pay</tspan>
  </text>
</svg>
`;

for (const [name, svg] of Object.entries(providers)) fs.writeFileSync(path.join(providersDir, name), svg);
for (const [name, svg] of Object.entries(methods)) fs.writeFileSync(path.join(methodsDir, name), svg);
console.log('wrote', Object.keys(providers).length, 'provider logos and', Object.keys(methods).length, 'method logos');
