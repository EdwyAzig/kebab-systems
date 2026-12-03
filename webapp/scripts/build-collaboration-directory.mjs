import {readFileSync,writeFileSync} from 'node:fs';
const root=new URL('../../',import.meta.url);
const read=name=>JSON.parse(readFileSync(new URL(name,root),'utf8'));
const initial=read('research/torino-collaborazione-base.json');
const osm=read('research/torino-metropolitana-osm.json');
const extra=read('research/torino-metropolitana-integrazioni.json');
const reviewed=read('research/torino-collaborazione-unioni.json');
const normalize=value=>value.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim().replace(/\s+/g,' ');
function key(place){const city=normalize(place.city??'Torino');return `${city}|${normalize(place.address).replace(new RegExp(`(?: \\d{5})? ${city}$`),'').replace(/ \d{5}$/,'')}`;}
function safeUrl(value){try{const url=new URL(value);return ['https:','http:'].includes(url.protocol)&&!url.username&&!url.password?url.href:undefined;}catch{return undefined;}}
const places=new Map();
for(const source of [initial,osm,extra])for(const entry of source.restaurants){
  const place={...entry,city:entry.city??'Torino',sourceUrl:safeUrl(entry.sourceUrl),website:safeUrl(entry.website)};
  const id=place.address?key(place):place.id;
  const previous=places.get(id);
  if(previous){
    const sources=[...new Set([previous.sourceUrl,...(previous.sources??[]),place.sourceUrl,...(place.sources??[])].filter(Boolean))];
    places.set(id,{...previous,...place,location:place.location??previous.location,locationPrecision:place.location?place.locationPrecision:previous.locationPrecision,openingHours:place.openingHours??previous.openingHours,aliases:[...new Set([...(previous.aliases??[]),previous.name,place.name])],sources});
  }else places.set(id,place);
}
// Unioni revisionate: stessa sede con civico abbreviato o nome diverso nelle fonti.
// Nessun accorpamento automatico per sola vicinanza: due attività possono essere adiacenti.
for(const review of reviewed.merges){
  const entries=[...places.entries()];
  const first=entries.find(([,p])=>p.id===review.keep);
  const second=entries.find(([,p])=>p.id===review.merge);
  if(!first||!second)throw new Error(`Unione non risolta: ${review.keep} / ${review.merge}`);
  const a=first[1],b=second[1];
  if(a.city!==b.city)throw new Error('Unione tra comuni diversi');
  const point=b.locationPrecision==='poi'&&b.location?b:a.location?a:b;
  const combined={...b,...a,location:point.location,locationPrecision:point.locationPrecision,locationSource:point.locationSource,openingHours:a.openingHours??b.openingHours,website:a.website??b.website,address:/\d/.test(a.address)?a.address:b.address,aliases:[...new Set([a.name,b.name,...(a.aliases??[]),...(b.aliases??[])])],sources:[...new Set([a.sourceUrl,b.sourceUrl,...(a.sources??[]),...(b.sources??[])].filter(Boolean))]};
  places.delete(first[0]);places.delete(second[0]);places.set(key(combined),combined);
}
const restaurants=[...places.values()].sort((a,b)=>a.city.localeCompare(b.city,'it')||a.name.localeCompare(b.name,'it'));
const data={checkedAt:'2026-12-03',scope:'Città metropolitana di Torino: ricerca su tutti i 312 comuni tramite OpenStreetMap, raccolta dei menù e integrazioni web. Copertura delle fonti disponibili, non un censimento completo dei locali fisici.',sourceSnapshotAt:osm.snapshotAt,coordinateSource:'OpenStreetMap / Nominatim',coordinatesCheckedAt:'2026-12-03',boundarySource:osm.boundarySource,statistics:{total:restaurants.length,municipalities:new Set(restaurants.map(p=>p.city)).size,withCoordinates:restaurants.filter(p=>p.location).length,withHours:restaurants.filter(p=>p.openingHours).length},restaurants};
const output=new URL('../data/collaboration-targets.json',import.meta.url);const text=JSON.stringify(data,null,2)+'\n';
if(process.argv.includes('--check')){if(readFileSync(output,'utf8')!==text)throw new Error('La directory non corrisponde alle fonti. Esegui lo script senza --check.');}
else writeFileSync(output,text);
console.log(JSON.stringify(data.statistics));
