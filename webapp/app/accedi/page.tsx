import { headers } from 'next/headers';
import AccessForm from '../access-form';
import { hasPasswordRecovery } from '../../lib/password-recovery';

export const metadata = { title: 'Accedi · REBITES' };

export default async function AccessPage({ searchParams }: { searchParams: Promise<{ mode?: string; reason?: string }> }) {
  const query = await searchParams;
  if (query.mode === 'reset') {
    const active = await hasPasswordRecovery((await headers()).get('cookie'));
    return <AccessForm initialMode={active ? 'reset' : 'recover'} expiredLink={!active} />;
  }
  return <AccessForm initialMode={query.mode === 'recover' ? 'recover' : 'login'} expiredLink={query.reason === 'link'} />;
}
