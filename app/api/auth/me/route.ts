import { NextResponse } from "next/server";

function decodeJwtPayload(token?: string) {
  if (!token) return null;
  try {
    const parts = token.split('.');
    if (parts.length < 2) return null;
    const payload = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(atob(payload).split('').map(function(c) {
      return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
    }).join(''));
    return JSON.parse(json);
  } catch (e) {
    return null;
  }
}

export async function GET(req: Request) {
  try {
    const cookie = req.headers.get('cookie') || '';
    const idMatch = cookie.match(/(?:^|; )id_token=([^;]+)/);
    const idToken = idMatch ? decodeURIComponent(idMatch[1]) : undefined;
    const payload = decodeJwtPayload(idToken);
    if (!payload) return NextResponse.json({ user: null });
    const user = {
      name: payload.name || payload['cognito:username'] || payload.email || '',
      initials: (payload.given_name ? payload.given_name[0] : (payload.name ? payload.name[0] : '?')) + (payload.family_name ? payload.family_name[0] : ''),
      avatarColor: payload.email ? `hsl(${Math.abs(payload.email.split('').reduce((a:any,c:any)=>a+c.charCodeAt(0),0))%360} 60% 40%)` : '#666'
    };
    return NextResponse.json({ user });
  } catch (e) {
    return NextResponse.json({ user: null });
  }
}
