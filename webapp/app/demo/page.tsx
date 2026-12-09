import Studio from '../studio';
import {DemoEntrance} from '../demo-entrance';
import {DemoPublicUrlProvider} from '../demo-public-url';
import {configuredDemoPublicUrl} from '../../lib/demo-session';
export const metadata = { title: 'REBITES · Demo', description: 'Locale di prova, nessun pagamento reale.' };
export default function DemoPage() { return <DemoPublicUrlProvider url={configuredDemoPublicUrl(process.env.DEMO_PUBLIC_URL)}><DemoEntrance><Studio mode="demo" /></DemoEntrance></DemoPublicUrlProvider>; }
