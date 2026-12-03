import { GET as read, POST as write } from '../../business/route';
import { withLiveVenue } from '../../../../lib/live-context';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, () => read(request), new URL(request.url).searchParams.get('area') === 'manage'); }
export function POST(request: Request) { return withLiveVenue(request, () => write(request)); }
