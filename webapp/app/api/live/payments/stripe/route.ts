import { GET as read, POST as write } from '../../../payments/stripe/route';
import { withLiveVenue } from '../../../../../lib/live-context';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withLiveVenue(request, () => read(), true); }
export function POST(request: Request) { return withLiveVenue(request, () => write(request), true); }
