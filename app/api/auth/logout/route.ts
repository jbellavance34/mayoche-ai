import { NextResponse } from "next/server";

const COGNITO_DOMAIN = process.env.COGNITO_DOMAIN;
const CLIENT_ID = process.env.COGNITO_CLIENT_ID;

export async function POST(req: Request) {
  // clear cookies
  const res = NextResponse.json({ ok: true });
  res.cookies.set({ name: 'id_token', value: '', maxAge: 0, path: '/' });
  res.cookies.set({ name: 'access_token', value: '', maxAge: 0, path: '/' });

  // optionally redirect user to hosted logout
  const body = await req.json().catch(() => ({}));
  if (body?.redirectToHosted) {
    const logoutUrl = `https://${COGNITO_DOMAIN}/logout?client_id=${CLIENT_ID}&logout_uri=${encodeURIComponent(body.redirectUri || '/')}`;
    return NextResponse.redirect(logoutUrl);
  }

  return res;
}
