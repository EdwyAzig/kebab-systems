export async function GET() { return Response.json({ configured: false, mode: 'unconfigured', connectionStatus: 'not_connected', chargesEnabled: false, accountId: null, message: 'Demo: nessun account di pagamento reale.' }); }
export async function POST() { return Response.json({ error: 'I collegamenti reali si attivano dalla gestione del tuo locale.' }, { status: 409 }); }
