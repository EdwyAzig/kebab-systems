const form = document.querySelector('#activation-form');
const submit = document.querySelector('#submit-button');
const loadError = document.querySelector('#load-error');
const submitError = document.querySelector('#submit-error');
const token = new URL(location.href).searchParams.get('invito');
let planId = 'essential';
let requestId = crypto.randomUUID();
let mode = 'demo';
function selectPlan(value) { planId = value; document.querySelectorAll('.plan-picker button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.plan === value))); }
document.querySelectorAll('[data-plan]').forEach(button => button.addEventListener('click', () => selectPlan(button.dataset.plan)));
async function initialize() {
  try {
    const [response, configuration] = await Promise.all([fetch(`/api/platform${token ? `?invito=${encodeURIComponent(token)}` : ''}`, { cache: 'no-store' }), fetch('/config.json')]);
    if (configuration.ok) { const config = await configuration.json(); document.querySelector('#demo-link').href = config.demoUrl; const activation = document.querySelector('#real-activation'); if (activation) activation.href = config.managementUrl + (token ? '?invito=' + encodeURIComponent(token) : ''); }
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Presentazione non disponibile. Riprova tra poco.');
    mode = data.mode;
    if (data.invitation) {
      document.querySelector('#invitation').hidden = false;
      document.querySelector('#invitation-name').textContent = data.invitation.restaurantName;
      document.querySelector('#invitation-address').textContent = `${data.invitation.address}, ${data.invitation.city}`;
      ['restaurantName', 'city', 'address'].forEach(name => { form.elements[name].value = data.invitation[name]; form.elements[name].readOnly = true; });
      if (data.invitation.alreadySubmitted) { loadError.textContent = 'L’interesse per questa sede è già stato registrato. Non è necessario inviarlo di nuovo.'; loadError.hidden = false; form.hidden = true; return; }
    }
    submit.disabled = !data.acceptingRequests; submit.textContent = mode === 'demo' ? 'Registra richiesta di prova' : 'Richiedi una dimostrazione';
    if (!data.acceptingRequests) { loadError.textContent = 'Le richieste di attivazione non sono ancora aperte.'; loadError.hidden = false; }
    if (mode !== 'demo') {
      document.querySelector('#demo-label').textContent = 'PRESENTAZIONE DEL SERVIZIO · Nessun abbonamento viene attivato dal modulo';
      document.querySelector('#contact-note').textContent = 'L’invio registra una richiesta di contatto. Non attiva un abbonamento.';
      // L'apertura reale richiede informativa e consenso aggiornati dall'operatore.
    }
  } catch (error) {
    loadError.hidden = false; loadError.textContent = error.message;
    submit.textContent = 'Servizio non disponibile'; submit.disabled = true;
    if (token) document.querySelector('#clear-invitation').hidden = false;
  }
}
form.addEventListener('submit', async event => {
  event.preventDefault(); if (!form.reportValidity() || submit.disabled) return;
  submit.disabled = true; submit.textContent = 'Registrazione…'; submitError.hidden = true;
  const values = Object.fromEntries(new FormData(form));
  try {
    const response = await fetch('/api/platform', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...values, contactConsent: form.elements.contactConsent.checked, planId, requestId, inviteToken: token || undefined }) });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Invio non riuscito. Riprova.');
    form.hidden = true; document.querySelector('#success').hidden = false;
    document.querySelector('#request-reference').textContent = `Riferimento: ${data.requestId}`;
    if (mode !== 'demo') { document.querySelector('#success h3').textContent = 'Richiesta registrata.'; document.querySelector('#success-message').textContent = 'La tua richiesta è stata salvata. Non sono stati attivati abbonamenti né effettuati pagamenti.'; }
    document.querySelector('#success h3').tabIndex = -1; document.querySelector('#success h3').focus();
    requestId = crypto.randomUUID();
  } catch (error) { submitError.textContent = error.message; submitError.hidden = false; submit.disabled = false; submit.textContent = mode === 'demo' ? 'Registra richiesta di prova' : 'Richiedi una dimostrazione'; }
});
initialize();
