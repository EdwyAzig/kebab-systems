import type { ChatGPTUser } from '../app/chatgpt-auth';
import { BusinessError } from './business-settings';
import { identityId, venueState } from './customer-service';
import { readRecord, writeRecord } from './platform-store';
import { customerReferral, mutateProgram, programContext, programInvitation, programSummary, readProgram, referralPresentations } from './referral-service';
import type { StoredReferral } from './referral-service';
import { referralBusiness } from './referral-domain';
import { collaborationPlaces, placeKey } from './collaboration-domain';
import type { VisitOutcome } from './collaboration-domain';
import targets from '../data/collaboration-targets.json' with {type:'json'};
import { withWorkspaceScope } from './workspace-scope';

export const collaborationTerms = { enabled: true, rewardCents: 1500, paidMonths: 1, expiryDays: 90 };
export type Collaborator = { name: string; createdAt: string };
export function withCollaborator<T>(user: ChatGPTUser, action: () => T): T {
  return withWorkspaceScope({ mode: 'live', ownerId: `collaborator:${user.userId}`, user, authenticated: true, role: 'customer' }, action);
}
export async function collaboratorSummary(user: ChatGPTUser) {
  return withCollaborator(user, async () => {
    const ownerId = `collaborator:${user.userId}`;
    const customerId = await identityId(user);
    const [profile, program, state, registry] = await Promise.all([
      readRecord<Collaborator>('collaborator', user.userId, user.userId),
      programSummary(user, customerId, false, ownerId), venueState(ownerId), readProgram(programContext(null).scope),
    ]);
    return { authenticated: true, profile: profile?.value ?? null, terms: collaborationTerms, referrals: program.referrals, directory: program.directory, places: collaborationPlaces(targets.restaurants,registry.referrals,registry.visits??[],customerId), rewards: state?.value.rewards.filter(r => r.customerId === customerId) ?? [] };
  });
}
export async function saveCollaborator(user: ChatGPTUser, name: unknown) {
  if (typeof name !== 'string' || name.trim().length < 2 || name.length > 50 || /[\u0000-\u001f]/.test(name)) throw new BusinessError('Inserisci un nome tra 2 e 50 caratteri.');
  return withCollaborator(user, async () => {
    const previous = await readRecord<Collaborator>('collaborator', user.userId, user.userId);
    return writeRecord('collaborator', user.userId, user.userId, { name: name.trim(), createdAt: previous?.value.createdAt ?? new Date().toISOString() }, previous?.version ?? 0);
  });
}
export async function inviteAsCollaborator(user: ChatGPTUser, body: Record<string, unknown>) {
  return withCollaborator(user, async () => {
    const profile = await readRecord<Collaborator>('collaborator', user.userId, user.userId);
    if (!profile) throw new BusinessError('Salva prima il tuo nome nel profilo collaboratore.', 409);
    const business=referralBusiness(body);const customerId=await identityId(user);const ownerId=`collaborator:${user.userId}`;
    return mutateProgram(programContext(null).scope, program=>{
      const key=placeKey(business.city,business.address);
      const existing=[...program.referrals].reverse().find(r=>r.city&&r.address&&placeKey(r.city,r.address)===key&&r.status!=='rejected');
      if(existing){
        const presentations=referralPresentations(existing);const own=presentations.find(item=>item.customerId===customerId&&item.ownerId===ownerId);
        if(own)return customerReferral(existing,own);
        if(existing.activation||existing.status!=='pending')throw new BusinessError('Il locale ha già avviato l’attivazione. Puoi registrare la visita, ma non aggiungere un nuovo invito.',409);
        const count=program.referrals.filter(r=>['pending','qualified'].includes(r.status)&&referralPresentations(r).some(p=>p.customerId===customerId)).length;
        if(count>=5)throw new BusinessError('Hai già cinque inviti aperti. Attendi il loro esito.',409);
        if(presentations.length>=100)throw new BusinessError('Questa sede ha raggiunto il limite di inviti.',409);
        const presentation={ownerId,customerId,inviteToken:crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-','')};
        existing.presentations=[...presentations,presentation];existing.updatedAt=new Date().toISOString();
        return customerReferral(existing,presentation);
      }
      if(program.leads.some(lead=>placeKey(lead.city,lead.address)===key))throw new BusinessError('Il locale ha già richiesto il servizio direttamente. Il premio non può essere attribuito dopo la richiesta.',409);
      if(program.referrals.filter(r=>['pending','qualified'].includes(r.status)&&referralPresentations(r).some(p=>p.customerId===customerId)).length>=5)throw new BusinessError('Hai già cinque inviti aperti. Attendi il loro esito.',409);
      if(program.referrals.length>=10000)throw new BusinessError('Limite del programma raggiunto. Contatta la piattaforma.',409);
      const referral:StoredReferral={...business,id:crypto.randomUUID(),ownerId,customerId,inviteToken:crypto.randomUUID().replaceAll('-','')+crypto.randomUUID().replaceAll('-',''),createdAt:new Date().toISOString(),status:'pending',stage:'received',paidMonths:0,terms:{rewardCents:1500,paidMonths:1,expiryDays:90}};
      referral.presentations=referralPresentations(referral);program.referrals.push(referral);return customerReferral(referral,referral.presentations[0]);
    });
  });
}

export async function publicCollaborationSummary() {
  const user={userId:'collaboration-public',displayName:'Visitatore',email:'',fullName:null};
  return withWorkspaceScope({mode:'live',ownerId:'collaboration-public',user,authenticated:false,role:'customer'},async()=>{
    const program=await readProgram(programContext(null).scope);
    return {authenticated:false,profile:null,terms:collaborationTerms,referrals:[],directory:[],places:collaborationPlaces(targets.restaurants,program.referrals,program.visits??[]),rewards:[]};
  });
}

export async function recordCollaborationVisit(user:ChatGPTUser,body:Record<string,unknown>){
  return withCollaborator(user,async()=>{
    if(!(await readRecord<Collaborator>('collaborator',user.userId,user.userId)))throw new BusinessError('Completa prima il profilo collaboratore.',409);
    if(body.confirmVisit!==true||!['presented','not_yet','interested'].includes(String(body.outcome)))throw new BusinessError('Conferma di aver parlato con il gestore e scegli l’esito.');
    const business=referralBusiness(body);const customerId=await identityId(user);const now=new Date().toISOString();
    return mutateProgram(programContext(null).scope,program=>{
      program.visits??=[];const key=placeKey(business.city,business.address);let place=program.visits.find(p=>placeKey(p.city,p.address)===key);
      const previous=place?.reports.find(report=>report.customerId===customerId);
      if(previous?.outcome===body.outcome)return {ok:true};
      const recent=program.visits.filter(p=>p.reports.some(r=>r.customerId===customerId&&Date.parse(r.at)>Date.now()-86400000)).length;
      if(!previous&&recent>=10)throw new BusinessError('Hai già registrato dieci nuove sedi oggi. Puoi proseguire domani.',429);
      if(!place){if(program.visits.length>=10000)throw new BusinessError('Limite del programma raggiunto.',409);place={id:crypto.randomUUID(),...business,reports:[]};program.visits.push(place);}
      const report={customerId,at:now,outcome:body.outcome as VisitOutcome,sequence:Math.max(0,...place.reports.map(r=>r.sequence??0))+1};
      place.reports=previous?place.reports.map(r=>r.customerId===customerId?report:r):[...place.reports,report];
      if(business.location)place.location=business.location;
      return {ok:true};
    });
  });
}

/** Una sola attribuzione per sede, fissata dal link usato per avviare l'attivazione. */
export async function reserveReferralAttribution(token:unknown,merchantOwnerId:string,merchantCustomerId:string,city:string,address:string){
  const scope=programContext(null).scope;
  const found=programInvitation(await readProgram(scope),token);
  if(!found)throw new BusinessError('Invito non disponibile.',409);
  const legacy=await readRecord<{ownerId:string}>('referral-subscription',found.referral.id,'platform-payments');
  return mutateProgram(scope,program=>{
    const invitation=programInvitation(program,token);
    if(!invitation)throw new BusinessError('Invito non disponibile.',409);
    const {referral,presentation}=invitation;
    if(referral.status!=='pending'||!referral.city||!referral.address||placeKey(referral.city,referral.address)!==placeKey(city,address))throw new BusinessError('L’invito non corrisponde alla sede.',409);
    if(legacy&&legacy.value.ownerId!==merchantOwnerId)throw new BusinessError('La sede ha già un’attivazione associata.',409);
    const selected=referral.activation??(legacy?{merchantOwnerId,ownerId:referral.ownerId,customerId:referral.customerId}:{merchantOwnerId,ownerId:presentation.ownerId,customerId:presentation.customerId});
    if(selected.merchantOwnerId!==merchantOwnerId)throw new BusinessError('La sede ha già un’attivazione associata.',409);
    if(selected.ownerId===merchantOwnerId||selected.customerId===merchantCustomerId)throw new BusinessError('Non puoi attribuire a te stesso l’attivazione del tuo locale.',409);
    referral.activation=selected;referral.ownerId=selected.ownerId;referral.customerId=selected.customerId;referral.updatedAt=new Date().toISOString();
    return referral.id;
  });
}
