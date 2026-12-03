import { GET as read, POST as write } from '../../studio/route';
import { withDemo } from '../../../../lib/demo-context';
export const dynamic = 'force-dynamic';
export function GET() { return withDemo(() => read()); }
export function POST(request: Request) { return withDemo(() => write(request)); }
