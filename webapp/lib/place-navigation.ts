export function placeDirections(place:{address:string;city:string;location?:{lat:number;lng:number};locationPrecision?:string}){
  const precise=place.location&&Number.isFinite(place.location.lat)&&Number.isFinite(place.location.lng)&&!['street','approximate'].includes(place.locationPrecision??'');
  const destination=precise?`${place.location!.lat},${place.location!.lng}`:`${place.address}, ${place.city}, Italia`;
  const google=new URL('https://www.google.com/maps/dir/');google.search=new URLSearchParams({api:'1',destination}).toString();
  const apple=new URL('https://maps.apple.com/directions');apple.search=new URLSearchParams({destination,mode:'driving'}).toString();
  return {google:google.href,apple:apple.href};
}
export function readableOpeningHours(value:string){
  const days:Record<string,string>={Mo:'Lun',Tu:'Mar',We:'Mer',Th:'Gio',Fr:'Ven',Sa:'Sab',Su:'Dom',PH:'Festivi',SH:'Vacanze scolastiche',off:'chiuso',open:'aperto'};
  if(value==='24/7')return 'Aperto 24 ore su 24';
  return value.replace(/\b(Mo|Tu|We|Th|Fr|Sa|Su|PH|SH|off|open)\b/g,part=>days[part]).replace(/;/g,' · ');
}
