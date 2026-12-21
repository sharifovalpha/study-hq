import React, { useEffect, useMemo, useState } from "react";
import ReactDOM from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import type { Session } from "@supabase/supabase-js";
import App from "./App";
import Login from "./components/Login";
import { StoreProvider } from "./store/StoreContext";
import { TimerProvider } from "./store/TimerContext";
import { createCloudBackend } from "./store/cloudBackend";
import { supabase } from "./lib/supabase";
import "./styles.css";
import { applyAppearance, cachedAppearance } from "./lib/appearance";

// Open in your look straight away (remembered from last time), even before
// you're logged in or your data has loaded.
const remembered = cachedAppearance();
if (remembered) applyAppearance(remembered);

// Registers the "service worker": a small background script that lets the
// app be installed and open offline. It updates itself when a new version ships.
registerSW({ immediate: true });

/** Shows the login screen until you are logged in, then the app with your cloud data. */
function AuthGate() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;
  const backend = useMemo(() => (userId ? createCloudBackend(userId) : null), [userId]);

  if (session === undefined) return <div className="loading">Loading…</div>;
  if (!backend) return <Login />;
  return (
    // key = user id: switching accounts starts completely fresh.
    <StoreProvider key={userId} backend={backend}>
      <TimerProvider>
        <App />
      </TimerProvider>
    </StoreProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <AuthGate />
  </React.StrictMode>
);
