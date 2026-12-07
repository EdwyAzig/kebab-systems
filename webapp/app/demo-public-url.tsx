'use client';
import {createContext,useContext,type ReactNode} from 'react';
const DemoPublicUrlContext=createContext<string|undefined>(undefined);
export function DemoPublicUrlProvider({url,children}:{url?:string;children:ReactNode}){return <DemoPublicUrlContext.Provider value={url}>{children}</DemoPublicUrlContext.Provider>;}
export function useDemoPublicUrl(){return useContext(DemoPublicUrlContext);}
