'use client';
import {createContext,useCallback,useContext,useEffect,useState,type ReactNode} from 'react';
import {RebitesDemoLoader} from './demo-loading';
const DemoReady=createContext<()=>void>(()=>{});
export function useDemoEntrance(){return useContext(DemoReady);}
export function DemoEntrance({children}:{children:ReactNode}){
 const [leaving,setLeaving]=useState(false),[revealed,setRevealed]=useState(false),[slow,setSlow]=useState(false),[reduced,setReduced]=useState(false);
 const ready=useCallback(()=>setLeaving(true),[]);
 useEffect(()=>{const media=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setReduced(media.matches);sync();media.addEventListener('change',sync);return()=>media.removeEventListener('change',sync);},[]);
 useEffect(()=>{if(!leaving)return;const timer=window.setTimeout(()=>setRevealed(true),reduced?0:420);return()=>window.clearTimeout(timer);},[leaving,reduced]);
 useEffect(()=>{if(revealed)return;const timer=window.setTimeout(()=>setSlow(true),12000);return()=>window.clearTimeout(timer);},[revealed]);
 return <DemoReady.Provider value={ready}><div className="demo-entrance-content" inert={!revealed} aria-hidden={!revealed||undefined}>{children}</div>{!revealed&&<div className="demo-entrance-overlay"><RebitesDemoLoader leaving={leaving} slow={slow&&!leaving} destination={slow&&typeof window!=='undefined'?window.location.href:undefined}/></div>}</DemoReady.Provider>;
}
