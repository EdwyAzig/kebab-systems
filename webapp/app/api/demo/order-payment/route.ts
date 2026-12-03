export function GET() { return Response.json({ options: [] }); }
export function POST() { return Response.json({ error: 'I pagamenti online non si attivano nella demo.' }, { status: 409 }); }
