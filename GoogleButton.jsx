import React, { useEffect, useRef, useState } from "react";

// The web client ID is public. Other deployments can supply their own ID.
export const googleClientId =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  (location.origin === "https://rooked.vercel.app"
    ? "482059799476-5pju6gnfl336ug6g3ivjke5t70jru5hj.apps.googleusercontent.com"
    : "");

let loading;
function loadGoogle() {
  if (window.google?.accounts?.id)
    return Promise.resolve(window.google.accounts.id);
  return (loading ??= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    function fail() {
      clearTimeout(timer);
      script.remove();
      loading = null;
      reject(
        Error(
          "Google sign-in couldn't load. Check your connection or browser settings.",
        ),
      );
    }
    const timer = setTimeout(fail, 12000);
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      if (!window.google?.accounts?.id) return fail();
      resolve(window.google.accounts.id);
    };
    script.onerror = fail;
    document.head.append(script);
  }));
}

export function GoogleButton({ client, working, workingSet, say }) {
  const slot = useRef(null);
  const [attempt, retry] = useState(0);
  const [status, setStatus] = useState("loading");
  useEffect(() => {
    const host = slot.current;
    let active = true,
      submitting = false;
    const fail = (message) => {
      if (!active) return;
      host.replaceChildren();
      say(message);
      setStatus("error");
    };
    async function mount() {
      setStatus("loading");
      const raw = btoa(
        String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
      );
      const bytes = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(raw),
      );
      const nonce = Array.from(new Uint8Array(bytes), (n) =>
        n.toString(16).padStart(2, "0"),
      ).join("");
      const googleId = await loadGoogle();
      if (!active) return;
      googleId.initialize({
        client_id: googleClientId,
        ux_mode: "popup",
        nonce,
        async callback({ credential }) {
          if (!active || submitting) return;
          submitting = true;
          workingSet(true);
          say("Signing in…");
          try {
            const { error } = await client.auth.signInWithIdToken({
              provider: "google",
              token: credential,
              nonce: raw,
            });
            if (error) throw error;
          } catch {
            fail("Google sign-in failed. Please try again.");
          } finally {
            if (active) workingSet(false);
          }
        },
      });
      googleId.renderButton(host, {
        theme: "outline",
        type: "standard",
        size: "large",
        shape: "rectangular",
        text: "signin_with",
        width: Math.min(400, host.clientWidth || 280),
      });
      setStatus("ready");
    }
    mount().catch((e) => fail(e.message));
    return () => {
      active = false;
      host.replaceChildren();
    };
  }, [attempt, client, say, workingSet]);
  return (
    <div inert={working} aria-busy={status === "loading"}>
      <div
        ref={slot}
        style={{ display: "grid", justifyItems: "center", minWidth: 0 }}
      />
      {status === "loading" && <small>Loading Google sign-in…</small>}
      {status === "error" && (
        <button className="secondary" onClick={() => retry((n) => n + 1)}>
          Retry Google sign-in
        </button>
      )}
    </div>
  );
}
