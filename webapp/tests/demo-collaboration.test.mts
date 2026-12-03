import assert from 'node:assert/strict';
import { before, after, describe, it } from 'node:test';
import { DEMO_LIFETIME_MS, demoLink, demoSession, rotateDemoSession } from '../lib/demo-session.ts';
import { buildDemoSeedOrders, isDemoSeedOrderId } from '../lib/demo-seed.ts';
import { referralBusiness } from '../lib/referral-domain.ts';
import { collaboratorSummary, inviteAsCollaborator, publicCollaborationSummary, recordCollaborationVisit, reserveReferralAttribution, saveCollaborator, withCollaborator } from '../lib/collaboration.ts';
import { mutateProgram, programContext, updateReferral } from '../lib/referral-service.ts';
import { collaborationPlaces, placeKey } from '../lib/collaboration-domain.ts';
import { withWorkspaceScope } from '../lib/workspace-scope.ts';
import { identityId } from '../lib/customer-service.ts';
import { writeRecord } from '../lib/platform-store.ts';

const alice = { userId: '00000000-0000-4000-8000-000000000001', email: 'alice@example.invalid', displayName: 'Alice', fullName: null };
const bob = { ...alice, userId: '00000000-0000-4000-8000-000000000002', email: 'bob@example.invalid' };
const originalFetch = globalThis.fetch;
const rows: Record<string, unknown>[] = [];
before(() => {
  process.env.SUPABASE_URL = 'https://collaboration-fixture.supabase.co'; process.env.SUPABASE_SERVICE_ROLE_KEY = 'synthetic-server-key';
  globalThis.fetch = async (input, init = {}) => {
    const url = new URL(typeof input === 'string' || input instanceof URL ? input : input.url);
    assert.equal(url.hostname, 'collaboration-fixture.supabase.co', 'Nessuna chiamata a servizi reali');
    assert.equal(url.pathname, '/rest/v1/platform_records');
    const matching = () => rows.filter(row => [...url.searchParams].every(([key, value]) => !value.startsWith('eq.') || String(row[key]) === value.slice(3)));
    if (init.method === 'POST') { const data = JSON.parse(String(init.body)); if (rows.some(row => row.id === data.id)) return Response.json({ code: '23505' }, { status: 409 }); rows.push(data); return Response.json([data]); }
    if (init.method === 'PATCH') { const found = matching(); found.forEach(row => Object.assign(row, JSON.parse(String(init.body)))); return Response.json(found); }
    return Response.json(matching());
  };
});
after(() => { globalThis.fetch = originalFetch; });

describe('demo ripetibile', () => {
  it('conserva una prova in corso e la rinnova dopo 24 ore', () => { const session = rotateDemoSession(1000); assert.equal(session.expiresAt, 1000 + DEMO_LIFETIME_MS); assert.deepEqual(demoSession(session, 1001), session); assert.notEqual(demoSession(session, session.expiresAt).generation, session.generation); });
  it('il reset crea uno spazio diverso senza riutilizzare i suoi ordini', () => { const a = rotateDemoSession(); const b = rotateDemoSession(); assert.notEqual(a.generation, b.generation); const ids = buildDemoSeedOrders(Date.now(), a.generation).map(order => order.id); const next = buildDemoSeedOrders(Date.now(), b.generation); assert.equal(next.length, 6); assert.ok(next.every(order => !ids.includes(order.id) && isDemoSeedOrderId(order.id))); });
  it('genera link sul sito corrente e conserva solo il token pubblico dell’invito', () => { const token = 'a'.repeat(64); assert.equal(demoLink('http://localhost:5173/gestione'), 'http://localhost:5173/demo'); assert.equal(demoLink('https://demo.example.test', token), `https://demo.example.test/demo?invito=${token}`); assert.equal(demoLink('https://demo.example.test', 'invalid'), 'https://demo.example.test/demo'); });
  it('accetta posizioni finite e rifiuta coordinate alterate', () => { const business = { restaurantName: 'Sede sintetica', city: 'Torino', address: 'Via Prova 123' }; assert.deepEqual(referralBusiness({ ...business, location: { lat: 45.07, lng: 7.68 } }).location, { lat: 45.07, lng: 7.68 }); for (const point of [{lat:91,lng:7},{lat:45,lng:NaN},{lat:'45',lng:7}]) assert.throws(() => referralBusiness({ ...business, location: point }), /Posizione/); });
});

describe('collaborazioni con trasporto e archivio simulati', () => {
  it('richiede il nome del collaboratore e lo salva nel suo contesto reale', async () => { await assert.rejects(() => inviteAsCollaborator(bob, {}), /Salva prima/); await assert.rejects(() => saveCollaborator(alice, '\n'), /nome/); await saveCollaborator(alice, 'Alice di prova'); const summary = await collaboratorSummary(alice); assert.equal(summary.profile?.name, 'Alice di prova'); assert.deepEqual((await collaboratorSummary(bob)).referrals, []); });
  it('attribuisce la sede all’identità server, ignorando identità inviate dal browser', async () => { const referral = await inviteAsCollaborator(alice, { restaurantName: 'Kebab sintetico', city: 'Torino', address: 'Via Esempio 987', location: {lat:45.07,lng:7.68}, ownerId: 'forged', customerId: 'forged' }); assert.equal(referral.customerId, await identityId(alice)); assert.equal(referral.inviteToken?.length, 64); assert.deepEqual(referral.terms, { rewardCents: 1500, paidMonths: 2, expiryDays: 90 }); assert.equal(referral.status, 'pending'); assert.equal((await collaboratorSummary(alice)).rewards.length, 0); });
  it('mostra agli altri solo il registro pubblico e consente inviti personali per la stessa sede', async () => { await saveCollaborator(bob, 'Bob di prova'); const summary = await collaboratorSummary(bob); assert.equal(summary.referrals.length, 0); assert.equal(summary.directory.length, 1); for (const field of ['customerId', 'ownerId', 'inviteToken', 'email', 'evidence']) assert.equal(field in summary.directory[0], false); const invitation=await inviteAsCollaborator(bob, { restaurantName: 'Altro nome', city: 'Torino', address: 'Via Esempio 987' }); const original=(await collaboratorSummary(alice)).referrals[0]; assert.equal(invitation.id,original.id);assert.notEqual(invitation.inviteToken,original.inviteToken);assert.equal(invitation.customerId,await identityId(bob)); });
  it('mantiene segnalazioni e profilo attraverso due spazi demo distinti', async () => { for (const ownerId of ['sandbox:one', 'sandbox:two']) await withWorkspaceScope({mode:'demo',ownerId,user:alice,authenticated:false,role:'owner'}, async () => { const summary = await collaboratorSummary(alice); assert.equal(summary.profile?.name, 'Alice di prova'); assert.equal(summary.referrals.length, 1); }); });
  it('non confonde un account verificato con la demo pubblica dell’hosting', async () => { process.env.KEBAB_DEMO_MODE = 'public'; assert.equal(programContext(alice).demo, false); await withCollaborator(alice, async () => { assert.equal(programContext(alice).demo, false); await assert.rejects(() => updateReferral(alice, { id: 'forged', paidMonths: 2, evidence: 'non verificata' }), /riservata|eventi verificati/); }); });
  it('non include premi appartenenti a un altro cliente', async () => { const id = await identityId(alice); await withCollaborator(alice, () => writeRecord('business', `collaborator:${alice.userId}`, `collaborator:${alice.userId}`, {rewards:[{id:'one',customerId:id},{id:'other',customerId:'customer-from-another-account'}],referrals:[],claims:[]})); const summary=await collaboratorSummary(alice); assert.deepEqual(summary.rewards.map(r=>r.id),['one']); });
});

describe('visite e attribuzione del premio',()=>{
  const place={restaurantName:'Kebab sintetico',city:'Torino',address:'Via Esempio 987',location:{lat:45.07,lng:7.68}};
  it('normalizza indirizzi con città e CAP senza perdere il civico',()=>{assert.equal(placeKey('Torino','Via Esempio 987, 10123 Torino'),placeKey('Torino','Via Esempio 987'));assert.notEqual(placeKey('Torino','Via Esempio 987'),placeKey('Torino','Via Esempio 988'));});
  it('richiede la dichiarazione della visita effettiva',async()=>{await assert.rejects(()=>recordCollaborationVisit(alice,{...place,outcome:'not_yet'}),/Conferma/);});
  it('conta una sola volta lo stesso profilo anche con richieste concorrenti',async()=>{await Promise.all([0,1].map(()=>recordCollaborationVisit(alice,{...place,outcome:'presented',confirmVisit:true,customerId:'forged'})));const selected=(await collaboratorSummary(alice)).places.find(p=>p.address===place.address)!;assert.equal(selected.peopleCount,1);assert.equal(selected.visitedByMe,true);});
  it('dopo un mancato assenso permette ad altre persone di presentare il locale',async()=>{await recordCollaborationVisit(bob,{...place,outcome:'not_yet',confirmVisit:true});const selected=(await collaboratorSummary(alice)).places.find(p=>p.address===place.address)!;assert.equal(selected.peopleCount,2);assert.equal(selected.state,'not_yet');const invite=await inviteAsCollaborator(alice,place);assert.ok(invite.inviteToken);});
  it('un nuovo esito non aggiunge una persona e l’interesse non diventa adesione',async()=>{await recordCollaborationVisit(alice,{...place,outcome:'interested',confirmVisit:true});const selected=(await collaboratorSummary(alice)).places.find(p=>p.address===place.address)!;assert.equal(selected.peopleCount,2);assert.equal(selected.state,'presented');});
  it('il pubblico vede conteggi ed esiti senza identità e senza token degli inviti',async()=>{const summary=await publicCollaborationSummary();const selected=summary.places.find(p=>p.address===place.address)!;assert.equal(selected.peopleCount,2);assert.equal(selected.visitedByMe,false);for(const field of ['customerId','reports','inviteToken','email','presentations'])assert.equal(field in selected,false);});
  it('blocca l’auto-segnalazione durante l’attivazione',async()=>{const invite=(await collaboratorSummary(alice)).referrals[0];await assert.rejects(()=>reserveReferralAttribution(invite.inviteToken,'merchant-one',awaitIdentity(),place.city,place.address),/te stesso/);function awaitIdentity(){return invite.customerId;}});
  it('assegna l’unico premio al link usato per attivare, senza furti da inviti successivi',async()=>{const a=(await collaboratorSummary(alice)).referrals[0];const b=(await collaboratorSummary(bob)).referrals[0];const id=await reserveReferralAttribution(b.inviteToken,'merchant-one','verified-merchant-id',place.city,place.address);assert.equal(id,b.id);await reserveReferralAttribution(a.inviteToken,'merchant-one','verified-merchant-id',place.city,place.address);assert.equal((await collaboratorSummary(alice)).referrals[0].attribution,'other');assert.equal((await collaboratorSummary(bob)).referrals[0].attribution,'yours');await assert.rejects(()=>reserveReferralAttribution(a.inviteToken,'merchant-two','different-merchant',place.city,place.address),/già un’attivazione/);});
  it('una visita negativa non può togliere un’adesione verificata',async()=>{await mutateProgram(programContext(null).scope,p=>{p.referrals[0].status='rewarded';});await recordCollaborationVisit(alice,{...place,outcome:'not_yet',confirmVisit:true});const selected=(await collaboratorSummary(alice)).places.find(p=>p.address===place.address)!;assert.equal(selected.state,'joined');assert.equal(selected.peopleCount,2);});
  it('risolve esiti nello stesso millisecondo senza cambiare il numero di persone',()=>{const points=collaborationPlaces([],[],[{id:'test',...place,reports:[{customerId:'a',at:'2026-12-03T10:00:00Z',outcome:'presented',sequence:1},{customerId:'b',at:'2026-12-03T10:00:00Z',outcome:'not_yet',sequence:2}]}]);assert.equal(points[0].state,'not_yet');assert.equal(points[0].peopleCount,2);});
});
