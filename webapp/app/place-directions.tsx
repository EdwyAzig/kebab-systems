'use client';
import { Navigation, Map } from 'lucide-react';
import { placeDirections } from '../lib/place-navigation';
import type { CollaborationPlace } from '../lib/collaboration-domain';
export default function PlaceDirections({place}:{place:CollaborationPlace}){
  const links=placeDirections(place);
  return <details className="place-directions"><summary><Navigation size={20}/>Vai<span>Scegli la tua mappa</span></summary><div><a href={links.google} target="_blank" rel="noopener noreferrer"><Map size={19}/>Google Maps</a><a href={links.apple} target="_blank" rel="noopener noreferrer"><Map size={19}/>Apple Maps</a></div></details>;
}
