import { normalizeBusiness } from './referral-domain';
import type { Referral } from './referral-domain';

export type VisitOutcome = 'presented' | 'not_yet' | 'interested';
export type VisitReport = { customerId: string; at: string; outcome: VisitOutcome; sequence?: number };
export type CollaborationVisit = { id: string; restaurantName: string; city: string; address: string; location?: {lat:number;lng:number}; reports: VisitReport[] };
export type CollaborationPlace = { id: string; restaurantName: string; city: string; address: string; location?: {lat:number;lng:number}; locationPrecision?: string; openingHours?:string; hoursNote?:string; addressNote?:string; aliases?:string[]; sourceUrl?:string; website?:string; state: 'unvisited' | 'presented' | 'not_yet' | 'joined'; peopleCount: number; visitedByMe: boolean; myOutcome?: VisitOutcome; lastVisitAt?: string };
export function placeKey(city: string, address: string) {
  const cleanCity = normalizeBusiness(city);
  const cleanAddress = normalizeBusiness(address).replace(new RegExp(`(?: \\d{5})? ${cleanCity}$`), '').replace(/ \d{5}$/, '');
  return `${cleanCity}|${cleanAddress}`;
}
export function placeStateLabel(state: CollaborationPlace['state']) {
  return { unvisited: 'Da presentare', presented: 'Segnalato', not_yet: 'Non ha ancora accettato', joined: 'Aderente' }[state];
}
export function collaborationPlaces(targets: {id:string;name:string;address:string;city?:string;location?:{lat:number;lng:number};locationPrecision?:string;openingHours?:string;hoursNote?:string;addressNote?:string;aliases?:string[];sourceUrl?:string;website?:string}[], referrals: Referral[], visits: CollaborationVisit[], customerId?: string): CollaborationPlace[] {
  const places = new Map<string, CollaborationPlace>();
  for (const target of targets) places.set(placeKey(target.city??'Torino',target.address), {id:target.id,restaurantName:target.name,city:target.city??'Torino',address:target.address,location:target.location,locationPrecision:target.locationPrecision,openingHours:target.openingHours,hoursNote:target.hoursNote,addressNote:target.addressNote,aliases:target.aliases,sourceUrl:target.sourceUrl,website:target.website,state:'unvisited',peopleCount:0,visitedByMe:false});
  for (const referral of [...referrals].sort((a,b)=>a.createdAt.localeCompare(b.createdAt))) {
    if (!referral.city || !referral.address) continue;
    const key=placeKey(referral.city,referral.address);const old=places.get(key);
    const joined=['rewarded','qualified'].includes(referral.status) || (referral.stage==='subscribed' && referral.paidMonths>0);
    places.set(key,{...old,id:old?.id??referral.id,restaurantName:old?.restaurantName??referral.restaurantName,city:old?.city??referral.city,address:old?.address??referral.address,location:old?.location??referral.location,state:joined?'joined':referral.status==='rejected'?'not_yet':'presented',peopleCount:old?.peopleCount??0,visitedByMe:false});
  }
  for (const visit of visits) {
    const key=placeKey(visit.city,visit.address);const old=places.get(key);
    const people=[...new Map(visit.reports.map(report=>[report.customerId,report])).values()];const last=[...people].sort((a,b)=>(b.sequence??0)-(a.sequence??0)||b.at.localeCompare(a.at))[0];const own=people.find(report=>report.customerId===customerId);
    places.set(key,{...old,id:old?.id??visit.id,restaurantName:old?.restaurantName??visit.restaurantName,city:old?.city??visit.city,address:old?.address??visit.address,location:old?.location??visit.location,state:old?.state==='joined'?'joined':last?.outcome==='not_yet'?'not_yet':people.length?'presented':old?.state??'unvisited',peopleCount:people.length,visitedByMe:Boolean(own),myOutcome:own?.outcome,lastVisitAt:last?.at});
  }
  return [...places.values()];
}
