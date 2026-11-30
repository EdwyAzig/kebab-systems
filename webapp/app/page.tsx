import Studio from './studio';
import { requireChatGPTUser } from './chatgpt-auth';
import { isPublicDemoAuth } from '../lib/runtime';

export const dynamic = 'force-dynamic';

export default async function Home() {
  // Solo Sites/ChatGPT richiede il login. Su Netlify isPublicDemoAuth evita il 404 su /signin-with-chatgpt.
  if (!isPublicDemoAuth()) {
    await requireChatGPTUser('/');
  }
  return <Studio />;
}
