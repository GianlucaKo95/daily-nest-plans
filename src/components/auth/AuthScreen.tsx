import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Field } from "@/components/planner/parts";
import { EntryScreen, TextButton } from "./EntryScreen";

interface AuthScreenProps {
  onSignIn: (email: string, password: string) => Promise<unknown>;
  onSignUp: (email: string, password: string) => Promise<unknown>;
  onResetPassword: (email: string) => Promise<unknown>;
  onContinueOffline: () => void;
}

type View = "login" | "register" | "reset";

const COPY: Record<View, { title: string; text: string; action: string }> = {
  login: { title: "Familienplaner", text: "Termine, Einkauf, Essen und Aufgaben für alle zu Hause.", action: "Anmelden" },
  register: { title: "Konto anlegen", text: "Danach legst du eine Familie an oder trittst einer bei.", action: "Konto anlegen" },
  reset: { title: "Neues Passwort", text: "Du bekommst einen Link per E-Mail.", action: "Link senden" },
};

export function AuthScreen({ onSignIn, onSignUp, onResetPassword, onContinueOffline }: AuthScreenProps) {
  const [view, setView] = useState<View>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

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
            title: "Das hat nicht geklappt",
            description: (error as { message?: string }).message ?? "Unbekannter Fehler",
            variant: "destructive",
          });
        } else {
          toast({ title: "E-Mail gesendet", description: "In der Nachricht ist ein Link für ein neues Passwort." });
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
          title: "Zustimmung fehlt",
          description: "Bitte stimme der Datenschutzerklärung zu.",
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
        toast({ title: "Das hat nicht geklappt", description: translated, variant: "destructive" });
      } else if (view === "register") {
        toast({ title: "Dein Konto ist angelegt" });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <EntryScreen
      title={COPY[view].title} text={COPY[view].text}
      footer={
        <>
          {view === "login" && <TextButton onClick={() => setView("register")}>Konto anlegen</TextButton>}
          {view === "login" && <TextButton onClick={() => setView("reset")}>Passwort vergessen</TextButton>}
          {view !== "login" && <TextButton onClick={() => setView("login")}>Zurück zur Anmeldung</TextButton>}
          <TextButton onClick={onContinueOffline}>Ohne Konto auf diesem Gerät nutzen</TextButton>
          <Link to="/datenschutz" className="flex min-h-10 items-center text-sm text-muted-foreground hover:text-foreground">Datenschutz</Link>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); handleSubmit(); }} className="space-y-4">
        <Field label="E-Mail">{(id) => <Input id={id} type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
        {view !== "reset" && (
          <Field label="Passwort" hint={view === "register" ? "Mindestens 8 Zeichen" : undefined}>
            {(id) => (
              <div className="relative">
                <Input
                  id={id} type={showPassword ? "text" : "password"} className="pr-11" value={password} onChange={(e) => setPassword(e.target.value)}
                  autoComplete={view === "register" ? "new-password" : "current-password"}
                />
                <button
                  type="button" aria-label={showPassword ? "Passwort verbergen" : "Passwort zeigen"} onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0 top-0 flex size-10 items-center justify-center text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </button>
              </div>
            )}
          </Field>
        )}
        {view === "register" && (
          <label className="flex cursor-pointer items-start gap-3 text-sm text-soft">
            <Checkbox checked={privacyAccepted} onCheckedChange={(v) => setPrivacyAccepted(v === true)} />
            <span>Ich habe die <Link to="/datenschutz" className="text-primary underline underline-offset-2">Datenschutzerklärung</Link> gelesen und stimme der Verarbeitung meiner Daten zu.</span>
          </label>
        )}
        <Button type="submit" className="w-full" disabled={loading || (view === "register" && !privacyAccepted)}>
          {loading && <Loader2 className="animate-spin" />}{COPY[view].action}
        </Button>
      </form>
    </EntryScreen>
  );
}
