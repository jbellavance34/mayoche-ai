import { NextResponse } from "next/server";

const COGNITO_DOMAIN = process.env.COGNITO_DOMAIN;
const CLIENT_ID = process.env.COGNITO_CLIENT_ID;

export async function POST(req: Request) {
  try {
    const { code, verifier, redirect } = await req.json();
    if (!code || !verifier) return NextResponse.json({ error: "missing" }, { status: 400 });

    const tokenUrl = `https://${COGNITO_DOMAIN}/oauth2/token`;
    const body = new URLSearchParams();
    body.set("grant_type", "authorization_code");
    body.set("client_id", CLIENT_ID || "");
    body.set("code", code);
    body.set("redirect_uri", redirect);
    body.set("code_verifier", verifier);

    const tokenRes = await fetch(tokenUrl, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
    });

    if (!tokenRes.ok) return NextResponse.json({ error: "token_failed" }, { status: 500 });

    const tokens = await tokenRes.json();

    const res = NextResponse.json({ ok: true });
    // set httpOnly cookies
    if (tokens.id_token) res.cookies.set({ name: "id_token", value: tokens.id_token, httpOnly: true, path: "/", secure: process.env.NODE_ENV === "production", sameSite: "lax" });
    if (tokens.access_token) res.cookies.set({ name: "access_token", value: tokens.access_token, httpOnly: true, path: "/", secure: process.env.NODE_ENV === "production", sameSite: "lax" });
    if (tokens.refresh_token) res.cookies.set({ name: "refresh_token", value: tokens.refresh_token, httpOnly: true, path: "/", secure: process.env.NODE_ENV === "production", sameSite: "lax" });
    return res;
  } catch (e) {
    return NextResponse.json({ error: "server_error" }, { status: 500 });
  }
}
