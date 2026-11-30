import Studio from './studio';
import { requireChatGPTUser } from './chatgpt-auth';
import { isPublicDemoAuth } from '../lib/runtime';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (!isPublicDemoAuth()) {
    await requireChatGPTUser('/');
  }
  return <Studio />;
}
