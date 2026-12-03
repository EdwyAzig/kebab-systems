import { GET as read, POST as write } from '../../photos/route';
import { withDemo } from '../../../../lib/demo-context';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withDemo(() => read(request)); }
export function POST(request: Request) { return withDemo(() => write(request)); }
