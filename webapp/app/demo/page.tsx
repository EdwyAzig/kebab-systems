import Studio from '../studio';
import {DemoPublicUrlProvider} from '../demo-public-url';
import {configuredDemoPublicUrl} from '../../lib/demo-session';
export const metadata = { title: 'REBITES · Demo', description: 'Locale di prova, nessun pagamento reale.' };
export default function DemoPage() { return <DemoPublicUrlProvider url={configuredDemoPublicUrl(process.env.DEMO_PUBLIC_URL)}><Studio mode="demo" /></DemoPublicUrlProvider>; }
