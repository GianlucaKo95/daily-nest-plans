/**
 * GoogleCallback
 *
 * Handles the OAuth redirect from Google after user grants permission.
 * URL: /auth/google/callback?code=...
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { handleGoogleCallback } from "@/lib/googleCalendar";
import { Loader2 } from "lucide-react";

export default function GoogleCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) {
      setStatus("error");
      setTimeout(() => navigate("/"), 2000);
      return;
    }

    handleGoogleCallback(code).then((ok) => {
      setStatus(ok ? "success" : "error");
      setTimeout(() => navigate("/"), 1500);
    });
  }, [searchParams, navigate]);

  const text = {
    loading: "Google Kalender wird verbunden",
    success: "Google Kalender ist verbunden",
    error: "Die Verbindung zu Google hat nicht geklappt",
  }[status];

  return (
    <main className="flex min-h-dvh items-center justify-center gap-3 px-4" role="status">
      {status === "loading" && <Loader2 className="animate-spin text-muted-foreground" />}
      <p>{text}</p>
    </main>
  );
}
