import { useState } from "react";
import { Users, Mail, Lock, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useNavigate } from "react-router-dom";

interface AuthScreenProps {
  onSignIn: (email: string, password: string) => Promise<unknown>;
  onSignUp: (email: string, password: string) => Promise<unknown>;
  onResetPassword: (email: string) => Promise<unknown>;
  onContinueOffline: () => void;
}

type View = "login" | "register" | "reset";

export function AuthScreen({ onSignIn, onSignUp, onResetPassword, onContinueOffline }: AuthScreenProps) {
  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const navigate = useNavigate();

  const handleSubmit = async () => {
    if (!email.trim()) {
      toast({ title: "E-Mail fehlt", variant: "destructive" });
      return;
    }

    setLoading(true);
    try {
      // Save pending join_family param so it survives registration redirect
      const pendingFamily = new URLSearchParams(window.location.search).get("join_family");
      if (pendingFamily) {
        localStorage.setItem("family-planner-pending-join", pendingFamily);
      }
      if (view === "reset") {
        const error = await onResetPassword(email);
        if (error) {
          toast({
            title: "Fehler",
            description: (error as { message?: string }).message ?? "Unbekannter Fehler",
            variant: "destructive",
          });
        } else {
          toast({ title: "E-Mail gesendet", description: "Prüfe dein Postfach für den Reset-Link." });
          setView("login");
        }
        return;
      }

      if (!password) {
        toast({ title: "Passwort fehlt", variant: "destructive" });
        return;
      }

      // Privacy consent required for registration
      if (view === "register" && !privacyAccepted) {
        toast({
          title: "Datenschutz erforderlich",
          description: "Bitte stimme der Datenschutzerklärung zu um fortzufahren.",
          variant: "destructive",
        });
        return;
      }

      const error = view === "login"
        ? await onSignIn(email, password)
        : await onSignUp(email, password);

      if (error) {
        const msg = (error as { message?: string }).message ?? "Unbekannter Fehler";
        const translated =
          msg.includes("Invalid login credentials") ? "E-Mail oder Passwort falsch." :
          msg.includes("User already registered") ? "Diese E-Mail ist bereits registriert." :
          msg.includes("Password should be at least") ? "Das Passwort muss mindestens 8 Zeichen lang sein." :
          msg;
        toast({ title: "Fehler", description: translated, variant: "destructive" });
      } else if (view === "register") {
        toast({ title: "Konto erstellt! 🎉", description: "Du wirst automatisch angemeldet." });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] flex flex-col items-center justify-center bg-background px-4 py-8">
      {/* Logo */}
      <div className="mb-8 flex flex-col items-center gap-3">
        <div className="h-16 w-16 rounded-2xl bg-primary flex items-center justify-center shadow-lg">
          <Users className="h-8 w-8 text-primary-foreground" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">Familienplaner</h1>
        <p className="text-sm text-muted-foreground text-center">
          Organisiert euer Familienleben gemeinsam
        </p>
      </div>

      {/* Card */}
      <div className="w-full max-w-sm bg-card border rounded-2xl p-6 shadow-md space-y-5">
        <h2 className="text-lg font-semibold text-foreground">
          {view === "login" ? "Anmelden" : view === "register" ? "Konto erstellen" : "Passwort zurücksetzen"}
        </h2>

        <div className="space-y-3">
          {/* Email */}
          <div className="space-y-1.5">
            <Label htmlFor="email">E-Mail</Label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input id="email" type="email" placeholder="familie@beispiel.de" value={email}
                onChange={(e) => setEmail(e.target.value)} className="pl-9"
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()} autoComplete="email" />
            </div>
          </div>

          {/* Password */}
          {view !== "reset" && (
            <div className="space-y-1.5">
              <Label htmlFor="password">Passwort</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input id="password" type={showPassword ? "text" : "password"} placeholder="••••••••"
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="pl-9 pr-10" onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                  autoComplete={view === "register" ? "new-password" : "current-password"} />
                <button type="button" onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors" tabIndex={-1}>
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          {/* Privacy consent checkbox — only on register */}
          {view === "register" && (
            <label className="flex items-start gap-3 cursor-pointer group">
              <div className="relative mt-0.5">
                <input
                  type="checkbox"
                  checked={privacyAccepted}
                  onChange={(e) => setPrivacyAccepted(e.target.checked)}
                  className="sr-only"
                />
                <div className={[
                  "h-5 w-5 rounded border-2 flex items-center justify-center transition-colors",
                  privacyAccepted ? "bg-primary border-primary" : "border-muted-foreground group-hover:border-primary"
                ].join(" ")}>
                  {privacyAccepted && (
                    <svg className="h-3 w-3 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </div>
              <span className="text-sm text-muted-foreground leading-relaxed">
                Ich habe die{" "}
                <button
                  type="button"
                  onClick={(e) => { e.preventDefault(); navigate("/datenschutz"); }}
                  className="text-primary font-medium hover:underline"
                >
                  Datenschutzerklärung
                </button>
                {" "}gelesen und stimme der Verarbeitung meiner Daten zu.
              </span>
            </label>
          )}
        </div>

        {/* Submit */}
        <Button onClick={handleSubmit}
          disabled={loading || (view === "register" && !privacyAccepted)}
          className="w-full">
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {view === "login" ? "Anmelden" : view === "register" ? "Konto erstellen" : "Reset-Link senden"}
        </Button>

        {/* Secondary actions */}
        <div className="space-y-2 text-center text-sm">
          {view === "login" && (
            <>
              <button onClick={() => setView("reset")}
                className="text-muted-foreground hover:text-foreground transition-colors block mx-auto">
                Passwort vergessen?
              </button>
              <p className="text-muted-foreground">
                Noch kein Konto?{" "}
                <button onClick={() => setView("register")} className="text-primary font-medium hover:underline">
                  Registrieren
                </button>
              </p>
            </>
          )}
          {view === "register" && (
            <p className="text-muted-foreground">
              Bereits ein Konto?{" "}
              <button onClick={() => setView("login")} className="text-primary font-medium hover:underline">
                Anmelden
              </button>
            </p>
          )}
          {view === "reset" && (
            <button onClick={() => setView("login")}
              className="text-muted-foreground hover:text-foreground transition-colors">
              ← Zurück zur Anmeldung
            </button>
          )}
        </div>

        {/* Divider + offline mode */}
        <div className="relative">
          <div className="absolute inset-0 flex items-center"><span className="w-full border-t" /></div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-card px-2 text-muted-foreground">oder</span>
          </div>
        </div>

        <Button variant="outline" onClick={onContinueOffline} className="w-full text-muted-foreground">
          Ohne Konto weitermachen
        </Button>
        <p className="text-center text-xs text-muted-foreground">
          Daten werden nur lokal auf diesem Gerät gespeichert.
        </p>
      </div>

      {/* Footer link */}
      <button onClick={() => navigate("/datenschutz")}
        className="mt-6 text-xs text-muted-foreground hover:text-foreground transition-colors">
        Datenschutzerklärung
      </button>
    </div>
  );
}
