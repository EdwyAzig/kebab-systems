'use client';
import { createContext, useContext } from 'react';
import type { ReactNode } from 'react';
const Context = createContext<'demo' | 'live'>('demo');
export function WorkspaceProvider({ mode, children }: { mode: 'demo' | 'live'; children: ReactNode }) { return <Context.Provider value={mode}>{children}</Context.Provider>; }
export function useDemo() { return useContext(Context) === 'demo'; }
