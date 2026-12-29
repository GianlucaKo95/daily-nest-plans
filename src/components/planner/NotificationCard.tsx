import { usePushNotifications, type PushStatus } from "@/hooks/usePushNotifications";
import { Section, SwitchRow } from "./parts";

const HINT: Record<PushStatus, string> = {
  idle: "Auf diesem Gerät ausgeschaltet",
  loading: "Wird eingerichtet",
  granted: "Kalender, Einkauf und Essen",
  denied: "In den Einstellungen des Browsers gesperrt",
  unsupported: "Dieser Browser kann das nicht",
};

export function NotificationCard({ familyId, userId }: { familyId: string | null; userId: string | null }) {
  const { status, isSubscribed, subscribe, unsubscribe } = usePushNotifications(familyId, userId);
  return (
    <Section title="Mitteilungen">
      <SwitchRow
        label="Wenn jemand etwas ändert" hint={isSubscribed ? HINT.granted : HINT[status]} checked={isSubscribed}
        disabled={status === "loading" || status === "unsupported"}
        onChange={(on) => (on ? subscribe() : unsubscribe())}
      />
    </Section>
  );
}
