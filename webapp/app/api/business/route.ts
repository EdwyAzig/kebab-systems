import { getChatGPTUser } from '../../chatgpt-auth';
import { loadSettings, listOrders } from '../../../lib/store';
import { DomainError } from '../../../lib/domain';
import { BusinessError, businessSettings } from '../../../lib/business-settings';
import { customerProfile, customerSummary, saveProfile, saveFavorite, venueState, emptyVenueState, redeemLoyalty, demoIdentity, mutateVenue } from '../../../lib/customer-service';
import { quoteBenefits } from '../../../lib/order-benefits';
import { programSummary, readProgram, programContext, submitReferral, updateReferral } from '../../../lib/referral-service';
export const dynamic = 'force-dynamic';
function response(body: unknown, status = 200) { return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } }); }
export async function GET(request: Request) {
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per aprire il profilo.' }, 401);
    const [settings, orders, profile, stored] = await Promise.all([loadSettings(user.userId), listOrders(user.userId), customerProfile(user), venueState(user.userId)]);
    const state = stored?.value ?? emptyVenueState();
    const canReview = demoIdentity(user) || process.env.PLATFORM_ADMIN_USER_ID === user.userId;
    const mode = demoIdentity(user) ? 'demo' : 'sites';
    const manage = new URL(request.url).searchParams.get('area') === 'manage';
    const summary = customerSummary(profile?.value ?? null, settings, orders, state, user.userId);
    let program: Awaited<ReturnType<typeof programSummary>> = { referrals: [], directory: [] };
    let programUnavailable = false;
    if (businessSettings(settings).referrals.enabled || manage) {
      try { program = await programSummary(user, profile?.value.id, manage); } catch { programUnavailable = true; }
    }
    const url = new URL(request.url);
    const commercialSiteUrl = process.env.PLATFORM_SITE_ORIGIN || (['127.0.0.1', 'localhost'].includes(url.hostname) ? `${url.protocol}//${url.hostname}:${url.port === '5174' ? '5176' : '5175'}` : null);
    return response({ ...summary, mode, canReview, commercialSiteUrl, programUnavailable, directory: program.directory, referrals: [...summary.referrals.map(referral => { const safe = { ...referral }; delete safe.evidence; return safe; }), ...program.referrals], ...(manage ? { reviewReferrals: [...(canReview ? state.referrals : []), ...(program.reviewReferrals ?? [])], merchantRequests: program.merchantRequests ?? [], rewardCount: state.rewards.length } : {}) });
  } catch { return response({ error: 'Profilo non disponibile. Riprova tra poco.' }, 503); }
}
export async function POST(request: Request) {
  try {
    const user = await getChatGPTUser();
    if (!user) return response({ error: 'Accedi per continuare.' }, 401);
    if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin) return response({ error: 'Origine non autorizzata.' }, 403);
    if (Number(request.headers.get('content-length') ?? 0) > 100000) throw new BusinessError('Richiesta troppo grande.', 413);
    const raw = await request.text(); if (raw.length > 100000) throw new BusinessError('Richiesta troppo grande.', 413);
    const body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new BusinessError('Richiesta non valida.');
    const settings = await loadSettings(user.userId);
    if (body.action === 'profile') { await saveProfile(user, user.userId, settings, body); return response({ ok: true }); }
    const profile = await customerProfile(user);
    const orders = await listOrders(user.userId);
    if (body.action === 'quote') return response(await quoteBenefits(user.userId, settings, { ...body, customerId: businessSettings(settings).accounts.enabled ? profile?.value.id : undefined }, orders));
    if (!profile || !businessSettings(settings).accounts.enabled) throw new BusinessError('Attiva prima il tuo profilo cliente.', 401);
    switch (body.action) {
      case 'favorite': await saveFavorite(user, user.userId, settings, body); break;
      case 'redeem': return response({ reward: await redeemLoyalty(user.userId, profile.value.id, settings, orders) });
      case 'referral': return response({ referral: await submitReferral(user, profile.value.id, settings, body) });
      case 'referral-stage': return response(await updateReferral(user, body));
      case 'referral-review': {
        if (!demoIdentity(user)) throw new BusinessError('Collega prima gli eventi verificati dell’abbonamento.', 501);
        const program = await readProgram(programContext(user).scope);
        if (program.referrals.some(r => r.id === body.id)) return response(await updateReferral(user, body));
        if (!demoIdentity(user) && process.env.PLATFORM_ADMIN_USER_ID !== user.userId) throw new BusinessError('La verifica dei nuovi abbonamenti è riservata alla piattaforma.', 403);
        const config = businessSettings(settings).referrals;
        if (!config.enabled) throw new BusinessError('Il programma inviti è disattivato.');
        if (!Number.isInteger(body.paidMonths) || body.paidMonths < config.paidMonths || typeof body.evidence !== 'string' || body.evidence.trim().length < 8 || body.evidence.length > 200) throw new BusinessError('Indica mensilità pagate ed evidenza della verifica.');
        await mutateVenue(user.userId, state => {
          const referral = state.referrals.find(r => r.id === body.id);
          if (!referral || referral.status !== 'pending') throw new BusinessError('Segnalazione già verificata o non trovata.', 409);
          const at = new Date(); const id = crypto.randomUUID();
          referral.status = 'rewarded'; referral.reviewedAt = at.toISOString(); referral.paidMonths = body.paidMonths; referral.evidence = body.evidence.trim(); referral.rewardId = id;
          state.rewards.push({ id, code: `INVITO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, customerId: referral.customerId, ownerId: user.userId, name: 'Invita un ristorante', valueCents: config.rewardCents, source: 'referral', pointsSpent: 0, createdAt: at.toISOString(), expiresAt: new Date(at.getTime() + config.expiryDays * 86400000).toISOString() });
        }); break;
      }
      default: throw new BusinessError('Operazione non valida.');
    }
    return response({ ok: true });
  } catch (error) {
    if (error instanceof BusinessError || error instanceof DomainError) return response({ error: error.message }, error.status);
    if (error instanceof SyntaxError) return response({ error: 'Richiesta non valida.' }, 400);
    console.error('Business write failed', error instanceof Error ? error.name : 'UnknownError', error instanceof Error ? error.stack?.split('\n').slice(1, 3).join('\n') : '');
    return response({ error: 'Operazione non riuscita. Riprova tra poco.' }, 503);
  }
}
