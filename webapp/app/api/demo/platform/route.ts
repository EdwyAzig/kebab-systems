import { withDemo } from '../../../../lib/demo-context';
import { GET as get, POST as post } from '../../platform/route';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return withDemo(() => get(request)); }
export function POST(request: Request) { return withDemo(() => post(request)); }
