import { UserError } from "./http";
import type { BringAccess } from "./store";

const BASE = process.env.BRING_URL ?? "https://api.getbring.com/rest";
const ARTICLES = process.env.BRING_ARTICLES_URL ?? "https://web.getbring.com/locale/articles.de-DE.json";
/** Public key of the Bring! web app, the same one Home Assistant uses. */
const API_KEY = "cof4Nc6D8saplXjE3h3HXqHH8m7VU2i1Gs0g85Sp";

export interface BringItem { name: string; spec: string }
export interface BringChange { op: "add" | "remove"; name: string; spec?: string }

interface Session { user: string; token: string; publicUser: string; expires: number }
interface RawItem { itemId?: string; name?: string; specification?: string }

const timeout = () => AbortSignal.timeout(15_000);

/**
 * Bring! stores articles under their Swiss names ("Rüebli") and the apps
 * translate them. Without the same translation every carrot would exist twice.
 */
class Articles {
  private names: { toGerman: Map<string, string>; toBring: Map<string, string> } | null = null;
  private retryAt = 0;

  async load() {
    if (this.names || Date.now() < this.retryAt) return;
    this.retryAt = Date.now() + 10 * 60_000;
    try {
      const res = await fetch(ARTICLES, { signal: timeout() });
      if (!res.ok) throw new Error(String(res.status));
      const all = Object.entries((await res.json()) as Record<string, string>).filter(([, v]) => typeof v === "string" && v);
      this.names = { toGerman: new Map(all), toBring: new Map(all.map(([k, v]) => [v.toLowerCase(), k])) };
    } catch (e) {
      console.warn("[bring] Artikelnamen nicht geladen:", e instanceof Error ? e.message : e);
    }
  }
  german = (id: string) => this.names?.toGerman.get(id) ?? id;
  bring = (name: string) => this.names?.toBring.get(name.trim().toLowerCase()) ?? name.trim();
}

const articles = new Articles();

export class Bring {
  private session: Session | null = null;

  constructor(readonly access: Pick<BringAccess, "email" | "password">) {}

  private headers(s?: Session): Record<string, string> {
    return {
      "X-BRING-API-KEY": API_KEY, "X-BRING-CLIENT": "webApp", "X-BRING-APPLICATION": "bring", "X-BRING-COUNTRY": "DE",
      ...(s && { Authorization: `Bearer ${s.token}`, "X-BRING-USER-UUID": s.user }),
    };
  }

  private async login(): Promise<Session> {
    if (this.session && this.session.expires > Date.now()) return this.session;
    const res = await fetch(`${BASE}/v2/bringauth`, {
      method: "POST", headers: this.headers(), signal: timeout(),
      body: new URLSearchParams({ email: this.access.email, password: this.access.password }),
    });
    if ([400, 401, 404].includes(res.status)) throw new UserError("Bring! lehnt E-Mail oder Passwort ab");
    if (!res.ok) throw new UserError("Bring! ist gerade nicht erreichbar", 502);
    const b = (await res.json()) as { uuid: string; access_token: string; expires_in: number; publicUuid?: string };
    this.session = { user: b.uuid, token: b.access_token, publicUser: b.publicUuid ?? "", expires: Date.now() + (b.expires_in - 120) * 1000 };
    return this.session;
  }

  private async call<T>(method: string, path: (user: string) => string, body?: (s: Session) => unknown): Promise<T> {
    for (let attempt = 0; ; attempt++) {
      const s = await this.login();
      const res = await fetch(`${BASE}${path(s.user)}`, {
        method, signal: timeout(),
        headers: { ...this.headers(s), ...(body && { "Content-Type": "application/json" }) },
        body: body && JSON.stringify(body(s)),
      });
      if (res.status === 401 && attempt === 0) { this.session = null; continue; }
      if (!res.ok) throw new UserError(`Bring! antwortet mit einem Fehler (${res.status})`, 502);
      const text = await res.text();
      return (text ? JSON.parse(text) : {}) as T;
    }
  }

  async lists() {
    const r = await this.call<{ lists?: { listUuid: string; name: string }[] }>("GET", (user) => `/bringusers/${user}/lists`);
    return (r.lists ?? []).map(({ listUuid, name }) => ({ listUuid, name }));
  }

  /**
   * Everything that still has to be bought. The answer decides what disappears
   * from the family's list, so an answer in an unknown shape is an error and not
   * an empty list.
   */
  async items(listUuid: string): Promise<BringItem[]> {
    await articles.load();
    const open = (r: unknown): RawItem[] | null => {
      const o = r as { items?: { purchase?: RawItem[] }; purchase?: RawItem[] } | null;
      const list = o?.items?.purchase ?? o?.purchase;
      return Array.isArray(list) ? list : null;
    };
    let list = open(await this.call("GET", () => `/v2/bringlists/${listUuid}`));
    // Some accounts only get their entries from the older address
    if (!list?.length) list = open(await this.call("GET", () => `/bringlists/${listUuid}`)) ?? list;
    if (!list) throw new UserError("Bring! hat eine unlesbare Liste geschickt", 502);
    return list.flatMap((i) => {
      const id = i.itemId ?? i.name;
      return id ? [{ name: articles.german(id), spec: i.specification ?? "" }] : [];
    });
  }

  async change(listUuid: string, changes: BringChange[]) {
    if (changes.length === 0) return;
    await articles.load();
    await this.call("PUT", () => `/v2/bringlists/${listUuid}/items`, () => ({
      changes: changes.map((c) => ({
        accuracy: "0.0", altitude: "0.0", latitude: "0.0", longitude: "0.0",
        itemId: articles.bring(c.name), spec: c.spec ?? "", uuid: "",
        operation: c.op === "add" ? "TO_PURCHASE" : "TO_RECENTLY",
      })),
      sender: "",
    }));
    if (!changes.some((c) => c.op === "add")) return;
    // Tells the other members of the list. Nice to have, so it may fail
    await this.call("POST", () => `/v2/bringnotifications/lists/${listUuid}`, (s) => ({
      arguments: [], listNotificationType: "CHANGED_LIST", senderPublicUserUuid: s.publicUser,
    })).catch(() => {});
  }
}
