// Login screen. Accounts are created in the Supabase dashboard
// (sign-ups are switched off so nobody else can make one).

import { useState, type FormEvent } from "react";
import { supabase } from "../lib/supabase";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setError(
        error.message.includes("Invalid login")
          ? "Wrong email or password."
          : !navigator.onLine
            ? "You're offline. Connect to the internet to log in."
            : error.message
      );
    }
    setBusy(false);
  };

  return (
    <div className="login">
      <form className="panel stack" onSubmit={submit}>
        <div className="brand" style={{ padding: 0, justifyContent: "center" }}>
          <img src="icon.svg" alt="" /> Study HQ
        </div>
        <p className="muted small" style={{ textAlign: "center", margin: 0 }}>Log in to sync between your laptop and phone.</p>
        <label className="field">Email
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label className="field">Password
          <input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <div className="small" style={{ color: "var(--bad)" }}>{error}</div>}
        <button className="btn primary" disabled={busy} style={{ justifyContent: "center" }}>
          {busy ? "Logging in…" : "Log in"}
        </button>
      </form>
    </div>
  );
}
