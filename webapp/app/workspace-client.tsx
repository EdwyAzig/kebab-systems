'use client';
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
import { photo } from '../lib/photos';
const Context = createContext<{ mode: 'demo' | 'live'; venue?: string }>({ mode: 'demo' });
export function WorkspaceProvider({ mode, venue, children }: { mode: 'demo' | 'live'; venue?: string; children: ReactNode }) { return <Context.Provider value={{ mode, venue }}>{children}</Context.Provider>; }
export function useDemo() { return useContext(Context).mode === 'demo'; }
export function useWorkspacePhoto() {
  const { mode, venue } = useContext(Context);
  return (id: string) => mode === 'live' && venue && /^upload-[a-f0-9-]{36}$/.test(id) ? `/api/live/photos?${new URLSearchParams({ id, venue })}` : photo(id) ?? undefined;
}
