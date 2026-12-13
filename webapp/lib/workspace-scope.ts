import { AsyncLocalStorage } from 'node:async_hooks';
import type { ChatGPTUser } from '../app/chatgpt-auth';

export type WorkspaceRole = 'owner' | 'kitchen' | 'customer';
export type WorkspaceScope = { mode: 'demo' | 'live'; ownerId: string; user: ChatGPTUser; authenticated: boolean; role: WorkspaceRole; slug?: string; guestUserId?: string };
const storage = new AsyncLocalStorage<WorkspaceScope>();
export const workspaceScope = () => storage.getStore();
export function withWorkspaceScope<T>(scope: WorkspaceScope, action: () => T): T { return storage.run(scope, action); }
export function workspaceOwner(fallback: string) { return workspaceScope()?.ownerId ?? fallback; }
export function liveWorkspace() { return workspaceScope()?.mode === 'live'; }
