import fs from 'fs';

const path = new URL('../data/payment-research.json', import.meta.url);
const data = JSON.parse(fs.readFileSync(path, 'utf8'));

const providerMeta = {
  revolut: { displayRank: 1, convenienceHint: 'Commissioni carte EU tra le più basse nei listini pubblicati', logo: '/payment-logos/providers/revolut.svg', platformRecommended: false },
  mollie: { displayRank: 2, convenienceHint: 'Carte italiane convenienti, più Satispay e BANCOMAT Pay', logo: '/payment-logos/providers/mollie.svg', platformRecommended: false },
  mypos: { displayRank: 3, convenienceHint: 'Percentuale competitiva senza canone dichiarato per il checkout', logo: '/payment-logos/providers/mypos.svg', platformRecommended: false },
  satispay: { displayRank: 4, convenienceHint: 'Molto usato in Italia; contratto dedicato al wallet Satispay', logo: '/payment-logos/providers/satispay.svg', platformRecommended: false },
  stripe: { displayRank: 5, convenienceHint: 'Consigliato per più locali sulla stessa piattaforma', logo: '/payment-logos/providers/stripe.svg', platformRecommended: true },
  nexi: { displayRank: 6, convenienceHint: 'Forte in Italia; prevede un canone del servizio online', logo: '/payment-logos/providers/nexi.svg', platformRecommended: false },
  viva: { displayRank: 7, convenienceHint: 'Checkout ospitato; costi medi superiori ai listini più bassi', logo: '/payment-logos/providers/viva.svg', platformRecommended: false },
  sumup: { displayRank: 8, convenienceHint: 'Percentuale semplice, ma più alta per i ticket tipici', logo: '/payment-logos/providers/sumup.svg', platformRecommended: false },
  paypal: { displayRank: 9, convenienceHint: 'Wallet riconosciuto; tariffa wallet nazionale elevata', logo: '/payment-logos/providers/paypal.svg', platformRecommended: false },
  'amazon-pay': { displayRank: 10, convenienceHint: 'Metodo aggiuntivo per chi ha già Amazon Pay', logo: '/payment-logos/providers/amazon-pay.svg', platformRecommended: false },
  adyen: { displayRank: 11, convenienceHint: 'Adatto a piattaforme articolate; offerta commerciale', logo: '/payment-logos/providers/adyen.svg', platformRecommended: false },
  fabrick: { displayRank: 12, convenienceHint: 'Preventivo su contratto; utile se già in ecosistema Sella', logo: '/payment-logos/providers/fabrick.svg', platformRecommended: false },
  scalapay: { displayRank: 13, convenienceHint: 'Rate; idoneità per asporto da confermare col fornitore', logo: '/payment-logos/providers/scalapay.svg', platformRecommended: false },
};

const methodMeta = {
  cards: { displayRank: 1, logo: '/payment-logos/methods/cards.svg' },
  'apple-pay': { displayRank: 2, logo: '/payment-logos/methods/apple-pay.svg' },
  'google-pay': { displayRank: 3, logo: '/payment-logos/methods/google-pay.svg' },
  satispay: { displayRank: 4, logo: '/payment-logos/methods/satispay.svg' },
  'bancomat-pay': { displayRank: 5, logo: '/payment-logos/methods/bancomat-pay.svg' },
  'paypal-wallet': { displayRank: 6, logo: '/payment-logos/methods/paypal.svg' },
  'american-express': { displayRank: 7, logo: '/payment-logos/methods/american-express.svg' },
  'revolut-pay': { displayRank: 8, logo: '/payment-logos/methods/revolut-pay.svg' },
  'amazon-pay': { displayRank: 9, logo: '/payment-logos/methods/amazon-pay.svg' },
  klarna: { displayRank: 10, logo: '/payment-logos/methods/klarna.svg' },
  'paypal-pay-later': { displayRank: 11, logo: '/payment-logos/methods/paypal-pay-later.svg' },
  scalapay: { displayRank: 12, logo: '/payment-logos/methods/scalapay.svg' },
  'pay-by-bank': { displayRank: 13, logo: '/payment-logos/methods/pay-by-bank.svg' },
  'bank-transfer': { displayRank: 14, logo: '/payment-logos/methods/bank-transfer.svg' },
  'sepa-direct-debit': { displayRank: 15, logo: '/payment-logos/methods/sepa-direct-debit.svg' },
  cash: { displayRank: 16, logo: '/payment-logos/methods/cash.svg' },
  'terminal-at-pickup': { displayRank: 17, logo: '/payment-logos/methods/terminal-at-pickup.svg' },
};

data.schemaVersion = 2;
data.scope = 'Opzioni per il checkout di un sito personalizzato per ristoranti italiani. Ordinati per convenienza indicativa sui listini pubblicati; preferenza salvata ≠ conto collegato.';
if (!data.guidance.some(line => line.includes('ordinati dai più convenienti'))) {
  data.guidance.push('I servizi sono ordinati dai più convenienti per un locale in Italia secondo i listini pubblicati; il contratto del singolo conto può cambiare il totale.');
}

data.providers = data.providers.map(provider => {
  const meta = providerMeta[provider.id];
  if (!meta) throw new Error('Missing provider meta ' + provider.id);
  return { ...provider, ...meta };
}).sort((a, b) => a.displayRank - b.displayRank);

data.methods = data.methods.map(method => {
  const meta = methodMeta[method.id];
  if (!meta) throw new Error('Missing method meta ' + method.id);
  return { ...method, ...meta };
}).sort((a, b) => a.displayRank - b.displayRank);

fs.writeFileSync(path, JSON.stringify(data, null, 2) + '\n');
console.log('providers', data.providers.map(p => p.displayRank + ':' + p.id).join(', '));
console.log('methods', data.methods.map(m => m.displayRank + ':' + m.id).join(', '));
