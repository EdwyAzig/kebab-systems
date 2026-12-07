import QRCode from 'qrcode-svg';
import { demoLink } from '../../../../lib/demo-session';
export const dynamic = 'force-dynamic';
export function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get('invito') ?? undefined;
  if (token && !/^[a-f\d]{64}$/.test(token)) return Response.json({ error: 'Invito non valido.' }, { status: 400 });
  const svg = new QRCode({ content: demoLink(url.origin, token,process.env.DEMO_PUBLIC_URL), padding: 4, width: 280, height: 280, color: '#111827', background: '#ffffff', ecl: 'M', container: 'svg', xmlDeclaration: false }).svg();
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, max-age=3600', 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; sandbox" } });
}
