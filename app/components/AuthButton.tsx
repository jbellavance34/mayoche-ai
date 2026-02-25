"use client";

import React, { useEffect, useState } from "react";

function base64UrlEncode(buffer: ArrayBuffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

async function sha256(plain: string) {
  const encoder = new TextEncoder();
  const data = encoder.encode(plain);
  return await crypto.subtle.digest("SHA-256", data);
}

function randomString(length = 64) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => (b % 36).toString(36)).join("");
}

export default function AuthButton() {
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!res.ok) return;
        const data = await res.json();
        if (mounted) setUser(data.user || null);
      } catch (e) {
        // ignore
      }
    })();
    return () => { mounted = false };
  }, []);

  async function startLogin() {
    const verifier = randomString(64);
    const challengeBuffer = await sha256(verifier);
    const challenge = base64UrlEncode(challengeBuffer);
    sessionStorage.setItem("pkce_verifier", verifier);

    const domain = process.env.NEXT_PUBLIC_COGNITO_DOMAIN;
    const clientId = process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID;
    if (!domain || !clientId) {
      alert('Cognito configuration missing: set NEXT_PUBLIC_COGNITO_DOMAIN and NEXT_PUBLIC_COGNITO_CLIENT_ID in .env.local and restart the dev server.');
      return;
    }
    const redirect = `${location.origin}/auth/callback`;
    const scope = encodeURIComponent("openid profile");
    const url = `https://${domain}/oauth2/authorize?response_type=code&client_id=${clientId}&redirect_uri=${encodeURIComponent(redirect)}&scope=${scope}&code_challenge=${challenge}&code_challenge_method=S256`;
    location.href = url;
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    location.reload();
  }

  if (user) {
    return (
      <div className="flex items-center gap-3">
        <div className="vote-avatar" style={{ background: user.avatarColor }}>{user.initials}</div>
        <div className="text-sm">
          <div className="font-semibold">{user.name}</div>
        </div>
        <button className="btn btn-ghost" onClick={signOut}>Sign out</button>
      </div>
    );
  }

  return (
    <button className="btn btn-primary" onClick={startLogin}>Sign in</button>
  );
}
