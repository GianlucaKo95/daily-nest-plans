import type { IncomingMessage } from "node:http";
import { UserError } from "./http";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const REMEMBER = 5 * 60_000;

/** Checks with Supabase that the request comes from a member of the family it asks for. */
export class Auth {
  private known = new Map<string, number>();

  constructor(private readonly url: string, private readonly anonKey: string) {}

  async family(req: IncomingMessage): Promise<string> {
    const token = /^Bearer (.+)$/.exec(req.headers.authorization ?? "")?.[1];
    const familyId = String(req.headers["x-family-id"] ?? "");
    if (!token || !UUID.test(familyId)) throw new UserError("Bitte melde dich an", 401);
    if (!this.url) throw new UserError("Der Server kennt eure Supabase-Adresse nicht", 503);

    const key = `${familyId}|${token}`;
    if ((this.known.get(key) ?? 0) > Date.now()) return familyId;

    const get = async (path: string) => {
      const res = await fetch(`${this.url}${path}`, {
        headers: { apikey: this.anonKey, Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(10_000),
      }).catch(() => { throw new UserError("Die Anmeldung lässt sich gerade nicht prüfen", 503); });
      if (res.status === 401 || res.status === 403) throw new UserError("Bitte melde dich neu an", 401);
      if (!res.ok) throw new UserError("Die Anmeldung lässt sich gerade nicht prüfen", 503);
      return res.json();
    };
    const user = (await get("/auth/v1/user")) as { id?: string };
    if (!user.id || !UUID.test(user.id)) throw new UserError("Bitte melde dich neu an", 401);
    const rows = await get(`/rest/v1/family_memberships?select=family_id&user_id=eq.${user.id}&family_id=eq.${familyId}`);
    if (!Array.isArray(rows) || rows.length === 0) throw new UserError("Du gehörst nicht zu dieser Familie", 403);

    if (this.known.size > 500) this.known.clear();
    this.known.set(key, Date.now() + REMEMBER);
    return familyId;
  }
}
