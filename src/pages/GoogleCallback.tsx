/**
 * GoogleCallback
 *
 * Handles the OAuth redirect from Google after user grants permission.
 * URL: /auth/google/callback?code=...
 */

import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { handleGoogleCallback } from "@/lib/googleCalendar";
import { Loader2, CheckCircle, XCircle } from "lucide-react";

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center space-y-4">
        {status === "loading" && (
          <>
            <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto" />
            <p className="text-muted-foreground">Google Kalender wird verbunden...</p>
          </>
        )}
        {status === "success" && (
          <>
            <CheckCircle className="h-10 w-10 text-green-500 mx-auto" />
            <p className="font-semibold text-foreground">Google Kalender verbunden!</p>
            <p className="text-sm text-muted-foreground">Du wirst weitergeleitet...</p>
          </>
        )}
        {status === "error" && (
          <>
            <XCircle className="h-10 w-10 text-destructive mx-auto" />
            <p className="font-semibold text-foreground">Verbindung fehlgeschlagen</p>
            <p className="text-sm text-muted-foreground">Du wirst weitergeleitet...</p>
          </>
        )}
      </div>
    </div>
  );
}
