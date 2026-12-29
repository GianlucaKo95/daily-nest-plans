import type { IncomingMessage, ServerResponse } from "node:http";
import type { AppleEventInput, AppleReminder } from "../src/types/apple";
import { Apple, keyOf } from "./apple";
import type { Auth } from "./auth";
import type { Claude } from "./claude";
import { Bring, type BringChange } from "./bring";
import { readJson, sendJson, text, UserError } from "./http";
import type { AppleAccess, Assignments, Store } from "./store";

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const REMINDER: AppleReminder[] = ["5min", "15min", "30min", "1h", "2h", "1d"];
const RECURRENCE = ["none", "daily", "weekly", "monthly", "yearly"] as const;

type Body = Record<string, unknown>;
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 50) : []);
const number = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);

/** Takes over only known fields with sensible values. */
function eventInput(b: Body): Partial<AppleEventInput> {
  const out: Partial<AppleEventInput> = {};
  if ("title" in b) {
    out.title = text(b.title, 300).trim();
    if (!out.title) throw new UserError("Der Termin braucht einen Namen");
  }
  if ("day" in b) {
    const day = text(b.day);
    const endDay = text(b.endDay) || day;
    if (!DAY.test(day) || !DAY.test(endDay) || endDay < day) throw new UserError("Das Datum passt nicht");
    Object.assign(out, { day, endDay });
    if (b.time) {
      const time = text(b.time);
      const endTime = text(b.endTime) || time;
      if (!TIME.test(time) || !TIME.test(endTime)) throw new UserError("Die Uhrzeit passt nicht");
      Object.assign(out, { time, endTime });
    }
  }
  if ("location" in b) Object.assign(out, { location: text(b.location) || undefined, lat: number(b.lat), lng: number(b.lng) });
  if ("people" in b) out.people = strings(b.people).filter((p) => /^[\w-]+$/.test(p));
  if ("isPrivate" in b) out.isPrivate = b.isPrivate === true;
  if ("birthYear" in b) {
    const year = number(b.birthYear);
    out.birthYear = year && year >= 1900 && year <= 2100 ? Math.round(year) : undefined;
  }
  if ("reminder" in b) out.reminder = REMINDER.find((r) => r === b.reminder);
  if ("recurrence" in b) out.recurrence = RECURRENCE.find((r) => r === b.recurrence) ?? "none";
  return out;
}

export class Api {
  private bring = new Map<string, Bring>();
  private apple = new Map<string, Apple>();

  constructor(private readonly store: Store, private readonly auth: Auth, private readonly claude: Claude) {}

  /** Keeps one client per family, so sessions and loaded events are reused. */
  private bringFor(familyId: string) {
    const access = this.store.get(familyId).bring;
    if (!access) throw new UserError("Bring! ist nicht verbunden", 409);
    let client = this.bring.get(familyId);
    if (!client) this.bring.set(familyId, (client = new Bring(access)));
    return { client, access };
  }

  private appleFor(familyId: string) {
    const access = this.store.get(familyId).apple;
    if (!access) throw new UserError("Der Apple-Kalender ist nicht verbunden", 409);
    let client = this.apple.get(familyId);
    if (!client) this.apple.set(familyId, (client = new Apple(access)));
    return { client, access };
  }

  /** Remembers what only this app knows about an Apple event. */
  private assign(familyId: string, key: string, patch: Assignments[string]) {
    const { assigned = {} } = this.store.get(familyId);
    const before = Object.hasOwn(assigned, key) ? assigned[key] : {};
    return this.store.set(familyId, { assigned: { ...assigned, [key]: { ...before, ...patch } } });
  }

  private async appleStatus(familyId: string) {
    const { client, access } = this.appleFor(familyId);
    return { user: access.user, calendars: await client.list(access.calendars), target: access.target };
  }

  async handle(req: IncomingMessage, res: ServerResponse, url: URL) {
    const route = `${req.method} ${url.pathname.slice("/api".length)}`;
    try {
      if (route === "GET /health") return sendJson(res, 200, { ok: true });
      const familyId = await this.auth.family(req);
      const body = req.method === "GET" ? {} : await readJson(req);
      sendJson(res, 200, (await this.run(route, familyId, body, url.searchParams)) ?? { ok: true });
    } catch (e) {
      if (e instanceof UserError) return sendJson(res, e.status, { error: e.message });
      console.error(`[api] ${route}:`, e instanceof Error ? e.message : e);
      sendJson(res, 500, { error: "Da ist etwas schiefgegangen" });
    }
  }

  private async run(route: string, familyId: string, body: Body, query: URLSearchParams): Promise<unknown> {
    switch (route) {
      case "GET /connections": {
        const { bring, apple } = this.store.get(familyId);
        return { bring: bring ? { email: bring.email, listUuid: bring.listUuid } : null, apple: apple ? { user: apple.user } : null, ai: this.claude.ready };
      }
      case "POST /ai":
        return { text: await this.claude.ask(familyId, text(body.prompt, 40_000), body.webSearch === true) };

      case "POST /bring/connect": {
        const access = { email: text(body.email).trim(), password: text(body.password) };
        if (!access.email || !access.password) throw new UserError("E-Mail und Passwort fehlen");
        const client = new Bring(access);
        const lists = await client.lists();
        if (lists.length === 0) throw new UserError("In diesem Bring!-Konto gibt es keine Liste");
        const before = this.store.get(familyId).bring?.listUuid;
        const listUuid = (lists.find((l) => l.listUuid === before) ?? lists.find((l) => /zuhause|einkauf/i.test(l.name)) ?? lists[0]).listUuid;
        await this.store.set(familyId, { bring: { ...access, listUuid } });
        this.bring.set(familyId, client);
        return { email: access.email, listUuid, lists };
      }
      case "GET /bring/lists":
        return { lists: await this.bringFor(familyId).client.lists() };
      case "PUT /bring/list": {
        const { client, access } = this.bringFor(familyId);
        const list = (await client.lists()).find((l) => l.listUuid === body.listUuid);
        if (!list) throw new UserError("Diese Liste gibt es in Bring! nicht");
        return this.store.set(familyId, { bring: { ...access, listUuid: list.listUuid } });
      }
      case "DELETE /bring":
        this.bring.delete(familyId);
        return this.store.set(familyId, { bring: undefined });
      case "GET /bring/items": {
        const { client, access } = this.bringFor(familyId);
        return { listUuid: access.listUuid, items: await client.items(access.listUuid) };
      }
      case "POST /bring/items": {
        const { client, access } = this.bringFor(familyId);
        const changes = (Array.isArray(body.changes) ? body.changes : []).slice(0, 200).flatMap((c: Body): BringChange[] => {
          const name = text(c?.name, 200).trim();
          return name && (c.op === "add" || c.op === "remove") ? [{ op: c.op, name, spec: text(c.spec, 200) }] : [];
        });
        return client.change(access.listUuid, changes);
      }

      case "POST /apple/connect": {
        const login = { user: text(body.user).trim(), password: text(body.password) };
        if (!login.user || !login.password) throw new UserError("Apple-ID und Passwort fehlen");
        const client = new Apple(login);
        const old = this.store.get(familyId).apple;
        const keep = old?.user === login.user ? old : undefined;
        const found = await client.list({});
        if (found.length === 0) throw new UserError("In iCloud gibt es keinen Kalender");
        const access: AppleAccess = { ...login, calendars: keep?.calendars ?? {}, target: keep?.target ?? (found.find((c) => /famil/i.test(c.name)) ?? found[0]).url };
        await this.store.set(familyId, { apple: access });
        this.apple.set(familyId, client);
        return this.appleStatus(familyId);
      }
      case "GET /apple":
        return this.appleStatus(familyId);
      case "PUT /apple": {
        const { access } = this.appleFor(familyId);
        const input = (body.calendars ?? {}) as Record<string, Body>;
        const known = (await this.appleStatus(familyId)).calendars.map((c) => c.url);
        const calendars = Object.fromEntries(known.map((u) => [u, input[u]
          ? { people: strings(input[u].people), hidden: input[u].hidden === true, birthdays: typeof input[u].birthdays === "boolean" ? input[u].birthdays : access.calendars[u]?.birthdays }
          : access.calendars[u] ?? {}]));
        const target = known.find((u) => u === body.target) ?? access.target;
        await this.store.set(familyId, { apple: { ...access, calendars, target } });
        return this.appleStatus(familyId);
      }
      case "DELETE /apple":
        this.apple.delete(familyId);
        return this.store.set(familyId, { apple: undefined });
      case "GET /apple/events": {
        const { client, access } = this.appleFor(familyId);
        const from = query.get("from") ?? "", to = query.get("to") ?? "";
        if (!DAY.test(from) || !DAY.test(to) || Date.parse(to) - Date.parse(from) > 800 * 86_400_000) throw new UserError("Der Zeitraum passt nicht");
        return { events: await client.events(from, to, access.calendars, this.store.get(familyId).assigned) };
      }
      case "POST /apple/events": {
        const { client, access } = this.appleFor(familyId);
        const input = eventInput(body);
        if (!input.title || !input.day || !input.endDay) throw new UserError("Name und Datum fehlen");
        const key = await client.create(text(body.calendar, 1000) || access.target || "", { people: [], ...input } as AppleEventInput);
        return input.birthYear ? this.assign(familyId, key, { birthYear: input.birthYear }) : undefined;
      }
      case "PATCH /apple/events": {
        const { client } = this.appleFor(familyId);
        const ref = text(body.ref, 1000), key = keyOf(ref);
        const { people, isPrivate, birthYear, ...rest } = eventInput(body);
        await client.check(ref);
        if ("people" in body || "isPrivate" in body || "birthYear" in body) {
          await this.assign(familyId, key, {
            ...("people" in body && { people }), ...("isPrivate" in body && { isPrivate }), ...("birthYear" in body && { birthYear }),
          });
        }
        return Object.keys(rest).length ? client.update(ref, rest) : undefined;
      }
      case "DELETE /apple/events": {
        const { client } = this.appleFor(familyId);
        const ref = text(body.ref, 1000), occurrence = text(body.occurrence) || undefined;
        await client.remove(ref, occurrence);
        if (occurrence) return;
        const { [keyOf(ref)]: _gone, ...assigned } = this.store.get(familyId).assigned ?? {};
        return this.store.set(familyId, { assigned });
      }
    }
    throw new UserError("Das kennt der Server nicht", 404);
  }
}
