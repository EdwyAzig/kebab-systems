import { withWorkspaceScope } from './workspace-scope';
export function withDemo<T>(action: () => T): T {
  const ownerId = process.env.KEBAB_DEMO_OWNER_ID?.trim() || 'sandbox-demo';
  return withWorkspaceScope({ mode: 'demo', ownerId, user: { userId: ownerId, email: 'demo@sites.test', displayName: 'Demo', fullName: null }, authenticated: true, role: 'owner' }, action);
}
