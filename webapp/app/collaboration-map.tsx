'use client';
import { useEffect, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import type { Map as LeafletMap, LayerGroup, LeafletMouseEvent } from 'leaflet';
import type { CollaborationPlace } from '../lib/collaboration-domain';
import { placeStateLabel } from '../lib/collaboration-domain';
import 'leaflet/dist/leaflet.css';

type Point = {lat:number;lng:number};
const glyphs = {
  unvisited:'<path d="M4 10V5h16v5M5 10v10h14V10M9 20v-6h6v6M3 10h18"/>',
  presented:'<path d="M5 5h14v11H9l-4 4V5Z"/><path d="M9 9h6M9 12h4"/>',
  not_yet:'<path d="M4 10a8 8 0 1 1 1 9M4 4v6h6"/><path d="M12 8v5l3 2"/>',
  joined:'<path d="m5 12 4 4L19 6"/>',
};
export default function CollaborationMap({items,selected,onPick,onSelect}:{items:CollaborationPlace[];selected:Point|null;onPick?:(point:Point)=>void;onSelect:(place:CollaborationPlace)=>void}){
  const [failed,setFailed]=useState(false);const container=useRef<HTMLDivElement>(null);const map=useRef<LeafletMap|null>(null);const group=useRef<LayerGroup|null>(null);
  const currentItems=useRef(items);currentItems.current=items;const select=useRef(onSelect);select.current=onSelect;const pick=useRef(onPick);pick.current=onPick;const point=useRef(selected);point.current=selected;const redraw=useRef<()=>void>(()=>{});
  useEffect(()=>{
    if(!container.current)return;let active=true;
    void import('leaflet').then(L=>{
      if(!active||!container.current)return;
      const current=L.map(container.current,{scrollWheelZoom:false}).setView([45.0703,7.6869],13);map.current=current;
      const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'});
      tiles.on('tileerror',()=>{if(active)setFailed(true);});tiles.addTo(current);group.current=L.layerGroup().addTo(current);
      current.on('click',(event:LeafletMouseEvent)=>pick.current?.({lat:Number(event.latlng.lat.toFixed(6)),lng:Number(event.latlng.lng.toFixed(6))}));
      redraw.current=()=>{
        if(!group.current)return;group.current.clearLayers();
        const cells=new Map<string,CollaborationPlace[]>();
        for(const item of currentItems.current.filter(item=>item.location)){
          const pixel=current.project([item.location!.lat,item.location!.lng],current.getZoom());const cell=`${Math.floor(pixel.x/48)}:${Math.floor(pixel.y/48)}`;
          const batch=cells.get(cell)??[];batch.push(item);cells.set(cell,batch);
        }
        for(const batch of cells.values()){
          if(batch.length>1){
            const lat=batch.reduce((sum,p)=>sum+p.location!.lat,0)/batch.length;const lng=batch.reduce((sum,p)=>sum+p.location!.lng,0)/batch.length;
            const icon=L.divIcon({className:'collaboration-cluster',html:`<span>${batch.length}</span>`,iconSize:[44,44],iconAnchor:[22,22]});
            const marker=L.marker([lat,lng],{icon,title:`${batch.length} locali: ingrandisci la mappa`,keyboard:true}).addTo(group.current);
            marker.on('click',()=>{
              if(current.getZoom()<18){current.fitBounds(batch.map(p=>[p.location!.lat,p.location!.lng] as [number,number]),{padding:[50,50],maxZoom:Math.min(19,current.getZoom()+3)});}
              else{const list=document.createElement('div');list.className='map-cluster-list';for(const place of batch){const button=document.createElement('button');button.textContent=place.restaurantName;button.onclick=()=>select.current(place);list.appendChild(button);}marker.bindPopup(list).openPopup();}
            });
            marker.getElement()?.setAttribute('aria-label',`${batch.length} locali vicini. Ingrandisci per scegliere.`);continue;
          }
          const item=batch[0];const own=item.visitedByMe?'<i class="map-mine-check">✓</i>':'';
          const count=item.peopleCount?`<b class="map-people-count">${Number(item.peopleCount)}</b>`:'';
          const icon=L.divIcon({className:'collaboration-map-pin',html:`<span class="map-dot ${item.state}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${glyphs[item.state]}</svg>${own}${count}</span>`,iconSize:[38,44],iconAnchor:[19,22]});
          const marker=L.marker([item.location!.lat,item.location!.lng],{icon,title:item.restaurantName,keyboard:true}).addTo(group.current);
          marker.on('click',()=>select.current(item));marker.getElement()?.setAttribute('aria-label',`${item.restaurantName}, ${item.address}. ${placeStateLabel(item.state)}. ${item.peopleCount} persone passate${item.visitedByMe?', già visitato da te':''}.`);
        }
        if(point.current)L.circleMarker([point.current.lat,point.current.lng],{radius:12,color:'#1d4ed8',fillOpacity:.2,weight:3}).bindTooltip('Posizione che stai indicando').addTo(group.current);
      };
      current.on('zoomend moveend',()=>redraw.current());redraw.current();
      const known=currentItems.current.filter(item=>item.location);
      if(known.length)current.fitBounds(known.map(item=>[item.location!.lat,item.location!.lng] as [number,number]),{padding:[30,30],maxZoom:13});
    }).catch(()=>{if(active)setFailed(true);});
    return()=>{active=false;map.current?.remove();map.current=null;group.current=null;redraw.current=()=>{};};
  },[]);
  useEffect(()=>{redraw.current();},[items,selected]);
  const extentKey=items.filter(item=>item.location).map(item=>item.id).join('|');
  useEffect(()=>{const known=items.filter(item=>item.location);if(map.current&&known.length)map.current.fitBounds(known.map(item=>[item.location!.lat,item.location!.lng] as [number,number]),{padding:[35,35],maxZoom:15});},[extentKey]);
  return <section className="collaboration-map"><header><MapPin size={22}/><div><h3>I locali, sulla mappa</h3><p>Tocca un punto per vedere indirizzo e persone passate.</p></div></header><div className="demo-map-canvas" ref={container} role="region" aria-label="Mappa dei locali di Torino con stato e visite"/>{onPick&&<p className="demo-map-caption">Tocca un punto libero per indicare la sede da proporre.</p>}<div className="demo-map-legend"><span><i className="unvisited"/>Da visitare</span><span><i className="pending"/>Segnalato</span><span><i className="joined"/>Aderente</span><span><i className="declined"/>Da riprovare</span></div><p className="demo-short-copy">La spunta indica i locali già visitati da te. I numeri raggruppati indicano locali vicini: ingrandisci per vederli.</p>{failed&&<p role="status">Cartografia non disponibile. Tutti i locali restano consultabili nell’elenco.</p>}</section>;
}
