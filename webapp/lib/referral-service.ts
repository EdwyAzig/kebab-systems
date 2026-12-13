import type { ChatGPTUser } from '../app/chatgpt-auth';
import type { Settings } from './catalog';
import { BusinessError, businessSettings } from './business-settings';
import { readRecord, writeRecord } from './platform-store';
import { demoIdentity, mutateVenue, venueState } from './customer-service';
import { assertReferralAvailable, commercialPlans, directoryEntry, merchantRequest, normalizeBusiness, referralBusiness, sameBusinessLocation } from './referral-domain';
import type { Referral, ReferralStage } from './referral-domain';
import { workspaceScope } from './workspace-scope';
import type { CollaborationVisit } from './collaboration-domain';

export type ReferralPresentation = { ownerId: string; customerId: string; inviteToken: string };
export type StoredReferral = Referral & { ownerId: string; terms: { rewardCents: number; paidMonths: number; expiryDays: number }; presentations?: ReferralPresentation[]; activation?: { merchantOwnerId: string; ownerId: string; customerId: string } };
type Lead = ReturnType<typeof merchantRequest> & { id: string; createdAt: string; referralId?: string };
export type Program = { referrals: StoredReferral[]; leads: Lead[]; visits?: CollaborationVisit[] };
export function programContext(user: ChatGPTUser | null) {
  const demo = Boolean(user && workspaceScope()?.mode === 'demo');
  const scope = demo ? `demo:${workspaceScope()?.ownerId ?? user!.userId}` : process.env.PLATFORM_SCOPE_ID?.trim() || 'platform-v1';
  return { scope, demo };
}
export async function readProgram(scope: string): Promise<Program> {
  return (await readRecord<Program>('referral-program', scope, scope))?.value ?? { referrals: [], leads: [] };
}
export async function mutateProgram<T>(scope: string, mutation: (program: Program) => T): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const stored = await readRecord<Program>('referral-program', scope, scope);
    const program = stored?.value ?? { referrals: [], leads: [] };
    const result = mutation(program);
    try { await writeRecord('referral-program', scope, scope, program, stored?.version ?? 0); return result; }
    catch (error) { if (!(error instanceof BusinessError) || error.status !== 409 || attempt === 3) throw error; }
  }
  throw new BusinessError('Richiesta in conflitto. Riprova.', 409);
}
export function referralPresentations(referral: StoredReferral): ReferralPresentation[] {
  return referral.presentations ?? (referral.inviteToken ? [{ownerId:referral.ownerId,customerId:referral.customerId,inviteToken:referral.inviteToken}] : []);
}
export function programInvitation(program: Program, token: unknown) {
  if(typeof token!=='string'||!/^[a-f\d]{64}$/.test(token))return undefined;
  for(const referral of program.referrals){const presentation=referralPresentations(referral).find(item=>item.inviteToken===token);if(presentation)return {referral,presentation};}
  return undefined;
}
export function customerReferral(referral: StoredReferral, presentation?: ReferralPresentation): Referral {
  return { id: referral.id, customerId: presentation?.customerId ?? referral.customerId, restaurantName: referral.restaurantName, createdAt: referral.createdAt, status: referral.status, paidMonths: referral.paidMonths, city: referral.city, address: referral.address, businessKey: referral.businessKey, stage: referral.stage, inviteToken: presentation?.inviteToken ?? referral.inviteToken, updatedAt: referral.updatedAt, retryAfter: referral.retryAfter, reason: referral.reason, reviewedAt: referral.reviewedAt, rewardId: referral.rewardId, terms: referral.terms, location: referral.location, attribution: referral.activation ? referral.activation.customerId === (presentation?.customerId ?? referral.customerId) ? 'yours' : 'other' : 'open' };
}
export async function programSummary(user: ChatGPTUser, customerId?: string, manage = false, ownerId = user.userId) {
  const { scope } = programContext(user);
  const program = await readProgram(scope);
  const canReview = demoIdentity(user) || (await import('./live-auth')).isPlatformAdmin(user);
  return {
    referrals: program.referrals.flatMap(r => { const own=referralPresentations(r).find(item=>item.customerId===customerId&&item.ownerId===ownerId);return own ? [customerReferral(r,own)] : r.customerId===customerId&&r.ownerId===ownerId ? [customerReferral(r)] : []; }),
    directory: [...program.leads.filter(l => !l.referralId).map(l => ({ id: l.id, restaurantName: l.restaurantName, city: l.city, address: l.address, status: 'pending' as const, stage: 'interested' as const })), ...[...new Map(program.referrals.map(r => [r.businessKey ?? r.id, r])).values()].map(directoryEntry)].slice(-200),
    ...(manage && canReview ? { reviewReferrals: program.referrals.filter(r => r.ownerId === user.userId).map(r=>customerReferral(r)), merchantRequests: program.leads.map(({ id, restaurantName, city, planId, createdAt, referralId }) => ({ id, restaurantName, city, planId, createdAt, referralId })) } : {}),
  };
}
export async function submitReferral(user: ChatGPTUser, customerId: string, settings: Settings, body: Record<string, unknown>, ownerId = user.userId) {
  const terms = businessSettings(settings).referrals;
  if (!terms.enabled) throw new BusinessError('Il programma inviti è disattivato.');
  const business = referralBusiness(body);
  const legacy = await venueState(ownerId);
  if (legacy?.value.referrals.some(r => r.status !== 'rejected' && normalizeBusiness(r.restaurantName) === normalizeBusiness(business.restaurantName))) throw new BusinessError('Questo locale compare già nelle segnalazioni precedenti. La piattaforma deve verificarne la sede prima di un nuovo invito.', 409);
  if (normalizeBusiness(business.restaurantName) === normalizeBusiness(settings.name) && (!businessSettings(settings).identity.address || normalizeBusiness(business.address) === normalizeBusiness(businessSettings(settings).identity.address))) throw new BusinessError('Presentaci un nuovo locale, diverso da questo.');
  const { scope } = programContext(user);
  return mutateProgram(scope, program => {
    if (program.referrals.length >= 10000) throw new BusinessError('Il programma ha raggiunto il limite. Contatta l’assistenza.', 409);
    if (program.leads.some(l => sameBusinessLocation(l.businessKey, business.businessKey))) throw new BusinessError('Questa sede ha già registrato il proprio interesse. Non può essere attribuita a un nuovo invito.', 409);
    assertReferralAvailable(program.referrals, business.businessKey, customerId);
    const referral: StoredReferral = { ...business, id: crypto.randomUUID(), inviteToken: crypto.randomUUID().replaceAll('-', '') + crypto.randomUUID().replaceAll('-', ''), ownerId, customerId, createdAt: new Date().toISOString(), status: 'pending', stage: 'received', paidMonths: 0, terms: { rewardCents: terms.rewardCents, paidMonths: terms.paidMonths, expiryDays: terms.expiryDays } };
    program.referrals.push(referral); return customerReferral(referral);
  });
}
export async function commercialInfo(user: ChatGPTUser | null, token: string | null) {
  const context = programContext(user);
  let invitation;
  if (token) {
    if (!/^[a-f\d]{64}$/.test(token)) throw new BusinessError('Invito non valido.', 404);
    const referral = programInvitation(await readProgram(context.scope),token)?.referral;
    if (!referral || referral.status === 'rejected') throw new BusinessError('Questo invito non è disponibile. Puoi richiedere informazioni senza invito.', 404);
    invitation = { restaurantName: referral.restaurantName, city: referral.city, address: referral.address, alreadySubmitted: referral.stage !== 'received' || referral.status !== 'pending' };
  }
  return { mode: context.demo ? 'demo' : 'live', plans: commercialPlans, invitation, acceptingRequests: context.demo || process.env.PLATFORM_LEADS_ENABLED === '1' };
}
export async function submitMerchant(user: ChatGPTUser | null, body: Record<string, unknown>) {
  const { scope, demo } = programContext(user);
  if (!demo && process.env.PLATFORM_LEADS_ENABLED !== '1') throw new BusinessError('Le richieste di attivazione non sono ancora aperte.', 503);
  const clean = merchantRequest(body);
  return mutateProgram(scope, program => {
    const previous = program.leads.find(l => l.requestId === clean.requestId);
    if (previous) {
      if (previous.businessKey !== clean.businessKey || previous.email !== clean.email || previous.planId !== clean.planId || previous.referralId !== programInvitation(program,body.inviteToken)?.referral.id) throw new BusinessError('La richiesta è cambiata. Ricarica la pagina prima di inviarla.', 409);
      return { ok: true, mode: demo ? 'demo' : 'live', requestId: previous.id };
    }
    if (program.leads.some(l => sameBusinessLocation(l.businessKey, clean.businessKey))) throw new BusinessError('Abbiamo già una richiesta per questa sede. Non occorre inviarla di nuovo.', 409);
    if (program.leads.length >= 500) throw new BusinessError('Le richieste sono temporaneamente sospese.', 429);
    let referral: StoredReferral | undefined;
    if (body.inviteToken) {
      referral = programInvitation(program,body.inviteToken)?.referral;
      if (!referral || referral.status !== 'pending' || referral.stage !== 'received' || !sameBusinessLocation(referral.businessKey,clean.businessKey)) throw new BusinessError('L’invito non corrisponde a questa sede o è già stato utilizzato.', 409);
    } else if (program.referrals.some(r => sameBusinessLocation(r.businessKey, clean.businessKey) && r.status !== 'rejected')) {
      throw new BusinessError('Questa sede ha un invito attivo: apri il collegamento ricevuto per mantenere l’attribuzione.', 409);
    }
    const lead: Lead = { ...clean, id: crypto.randomUUID(), createdAt: new Date().toISOString(), referralId: referral?.id };
    program.leads.push(lead);
    if (referral) { referral.stage = 'interested'; referral.updatedAt = lead.createdAt; }
    return { ok: true, mode: demo ? 'demo' : 'live', requestId: lead.id };
  });
}
export async function updateReferral(user: ChatGPTUser, body: Record<string, unknown>) {
  if (!demoIdentity(user) && !(await import('./live-auth')).isPlatformAdmin(user)) throw new BusinessError('Operazione riservata alla piattaforma.', 403);
  const { scope, demo } = programContext(user);
  // La verifica manuale serve al collaudo; la produzione dovrà usare eventi di fatturazione verificati.
  if (!demo) throw new BusinessError('Collega prima gli eventi verificati dell’abbonamento.', 501);
  const id = body.id;
  const referral = (await readProgram(scope)).referrals.find(r => r.id === id && r.ownerId === user.userId);
  if (!referral) throw new BusinessError('Segnalazione non trovata.', 404);
  if (body.stage) {
    if (!['interested', 'subscribed', 'declined'].includes(String(body.stage))) throw new BusinessError('Esito non valido.');
    return mutateProgram(scope, program => {
      const current = program.referrals.find(r => r.id === id)!;
      if (current.status !== 'pending') throw new BusinessError('La segnalazione è già conclusa.', 409);
      if (body.stage === 'declined' && (typeof body.reason !== 'string' || body.reason.trim().length < 8 || body.reason.length > 200)) throw new BusinessError('Spiega il motivo dell’esito, fino a 200 caratteri.');
      current.stage = body.stage as ReferralStage; current.updatedAt = new Date().toISOString();
      if (body.stage === 'declined') { current.status = 'rejected'; current.reason = (body.reason as string).trim(); current.retryAfter = new Date(Date.now() + 90 * 86400000).toISOString(); }
      return { ok: true };
    });
  }
  if (referral.status === 'rewarded') return { ok: true };
  if (referral.status === 'rejected') throw new BusinessError('La segnalazione è stata rifiutata.', 409);
  if (!Number.isInteger(body.paidMonths) || Number(body.paidMonths) < referral.terms.paidMonths || Number(body.paidMonths) > 24 || typeof body.evidence !== 'string' || body.evidence.trim().length < 8 || body.evidence.length > 200) throw new BusinessError('Indica mensilità pagate ed evidenza della verifica.');
  await mutateProgram(scope, program => {
    const current = program.referrals.find(r => r.id === id)!;
    if (current.status === 'rejected') throw new BusinessError('La segnalazione è stata rifiutata.', 409);
    if (current.status === 'rewarded') return;
    if (program.referrals.some(r => r.id !== id && ['qualified', 'rewarded'].includes(r.status) && r.evidence?.trim().toLowerCase() === (body.evidence as string).trim().toLowerCase())) throw new BusinessError('Questa verifica è già associata a un altro locale.', 409);
    current.status = 'qualified'; current.paidMonths = Number(body.paidMonths); current.evidence = (body.evidence as string).trim(); current.reviewedAt = new Date().toISOString();
  });
  const rewardId = `referral-${referral.id}`;
  await mutateVenue(referral.ownerId, state => {
    if (state.rewards.some(r => r.id === rewardId)) return;
    const at = new Date();
    state.rewards.push({ id: rewardId, code: `INVITO-${referral.id.replaceAll('-', '').slice(0, 12).toUpperCase()}`, customerId: referral.customerId, ownerId: referral.ownerId, name: 'Un locale in più, un menù per te', valueCents: referral.terms.rewardCents, source: 'referral', pointsSpent: 0, createdAt: at.toISOString(), expiresAt: new Date(at.getTime() + referral.terms.expiryDays * 86400000).toISOString() });
  });
  await mutateProgram(scope, program => { const current = program.referrals.find(r => r.id === id)!; current.status = 'rewarded'; current.rewardId = rewardId; current.updatedAt = new Date().toISOString(); });
  return { ok: true };
}
