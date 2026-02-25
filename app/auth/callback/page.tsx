"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function CallbackPage() {
  const router = useRouter();

  useEffect(() => {
    (async () => {
      const params = new URLSearchParams(location.search);
      const code = params.get("code");
      if (!code) {
        router.replace("/");
        return;
      }
      const verifier = sessionStorage.getItem("pkce_verifier");
      try {
        const res = await fetch("/api/auth/token", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ code, verifier, redirect: location.origin + "/auth/callback" }),
        });
        if (res.ok) {
          router.replace("/");
        } else {
          router.replace("/");
        }
      } catch (e) {
        router.replace("/");
      }
    })();
  }, [router]);

  return <div>Signing in...</div>;
}
