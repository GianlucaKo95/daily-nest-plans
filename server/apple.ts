import { randomUUID } from "node:crypto";
import { DAVClient, type DAVCalendar } from "tsdav";
import type { AppleCalendarInfo, AppleEvent, AppleEventInput } from "../src/types/apple";
import { UserError } from "./http";
import { create, dropOccurrence, expand, isSeries, update } from "./ics";
import type { AppleAccess, Assignments } from "./store";

const SERVER = process.env.CALDAV_URL ?? "https://caldav.icloud.com";
const LIST_AGE = 15_000;

/** File name of an event. Stays the same when it moves to another calendar. */
export const keyOf = (ref: string) => ref.slice(ref.lastIndexOf("/") + 1);

interface Cached { version: string; from: string; to: string; objects: { url: string; data: string }[] }

const within = <T>(work: Promise<T>, ms = 30_000): Promise<T> => {
  let timer: NodeJS.Timeout;
  return Promise.race([
    work,
    new Promise<never>((_, no) => { timer = setTimeout(() => no(new UserError("iCloud antwortet gerade nicht", 504)), ms); }),
  ]).finally(() => clearTimeout(timer));
};

/** The calendars of one Apple account. */
export class Apple {
  private client: DAVClient | null = null;
  private calendars: DAVCalendar[] = [];
  private calendarsAt = 0;
  private cache = new Map<string, Cached>();

  constructor(readonly access: Pick<AppleAccess, "user" | "password">) {}

  private async connect(maxAge = LIST_AGE): Promise<DAVClient> {
    if (this.client && Date.now() - this.calendarsAt < maxAge) return this.client;
    const client = this.client ?? new DAVClient({
      serverUrl: SERVER, authMethod: "Basic", defaultAccountType: "caldav",
      credentials: { username: this.access.user.trim(), password: this.access.password.replace(/\s+/g, "") },
    });
    try {
      if (!this.client) await within(client.login());
      const all = await within(client.fetchCalendars());
      // Reminder lists come along as calendars without events
      this.calendars = all.filter((c) => !c.components?.length || c.components.includes("VEVENT"));
    } catch (e) {
      if (e instanceof UserError) throw e;
      if (/401|unauthori|invalid credentials/i.test(String(e))) {
        throw new UserError("Apple lehnt die Anmeldung ab. Es braucht die Apple-ID und ein app-spezifisches Passwort, nicht das normale.");
      }
      throw new UserError("iCloud ist gerade nicht erreichbar", 502);
    }
    this.client = client;
    this.calendarsAt = Date.now();
    return client;
  }

  async list(settings: AppleAccess["calendars"]): Promise<AppleCalendarInfo[]> {
    await this.connect();
    const nameOf = (c: DAVCalendar) => (typeof c.displayName === "string" && c.displayName ? c.displayName : "Kalender");
    return this.calendars.map((c) => ({
      url: c.url,
      name: nameOf(c),
      color: /^#[0-9a-f]{6}/i.exec(String(c.calendarColor ?? ""))?.[0],
      hidden: settings[c.url]?.hidden ?? false,
      people: settings[c.url]?.people ?? [],
      birthdays: settings[c.url]?.birthdays ?? /geburtstag|birthday/i.test(nameOf(c)),
    }));
  }

  /** The calendar an object belongs to. Keeps requests away from every other address. */
  private owner(ref: string): DAVCalendar {
    const calendar = this.calendars.find((c) => ref.startsWith(c.url) && !ref.slice(c.url.length).includes(".."));
    if (!calendar) throw new UserError("Der Termin gehört zu keinem verbundenen Kalender", 404);
    return calendar;
  }

  private async objects(client: DAVClient, calendar: DAVCalendar, from: string, to: string) {
    const version = String(calendar.ctag ?? calendar.syncToken ?? "");
    const hit = this.cache.get(calendar.url);
    if (hit && version && hit.version === version && hit.from <= from && hit.to >= to) return hit.objects;
    // Keep what was loaded before in the window, otherwise two people looking at different months reload in turns
    const start = hit && hit.from < from ? hit.from : from;
    const end = hit && hit.to > to ? hit.to : to;
    const found = await within(client.fetchCalendarObjects({
      calendar, timeRange: { start: `${start}T00:00:00.000Z`, end: `${end}T23:59:59.000Z` },
    }));
    const objects = found.filter((o) => typeof o.data === "string").map((o) => ({ url: o.url, data: o.data as string }));
    this.cache.set(calendar.url, { version, from: start, to: end, objects });
    return objects;
  }

  async events(from: string, to: string, settings: AppleAccess["calendars"], assigned: Assignments = {}): Promise<AppleEvent[]> {
    const client = await this.connect();
    const lists = await Promise.all(
      this.calendars.filter((c) => !settings[c.url]?.hidden).map(async (calendar) =>
        (await this.objects(client, calendar, from, to)).flatMap((o) => {
          try {
            const key = keyOf(o.url);
            const own = Object.hasOwn(assigned, key) ? assigned[key] : {};
            return expand(o.data, o.url, calendar.url, from, to).map((e) => ({ ...e, ...own }));
          } catch (e) {
            console.warn("[apple] Termin nicht lesbar:", e instanceof Error ? e.message : e);
            return [];
          }
        })
      )
    );
    return lists.flat();
  }

  /** Fails for addresses outside the connected calendars. */
  async check(ref: string) {
    await this.connect(60 * 60_000);
    this.owner(ref);
  }

  private changed(url: string) {
    this.cache.delete(url);
    this.calendarsAt = 0; // the next read asks for the new versions
  }

  async create(calendarUrl: string, input: AppleEventInput) {
    const client = await this.connect(60 * 60_000);
    const calendar = this.calendars.find((c) => c.url === calendarUrl) ?? this.calendars[0];
    if (!calendar) throw new UserError("In iCloud gibt es keinen Kalender");
    const uid = randomUUID();
    const res = await within(client.createCalendarObject({ calendar, iCalString: create(uid, input), filename: `${uid}.ics` }));
    this.changed(calendar.url);
    if (res.status === 403) throw new UserError("In diesen Kalender darfst du nichts eintragen");
    if (!res.ok) throw new UserError(`iCloud hat den Termin nicht angenommen (${res.status})`, 502);
    return `${uid}.ics`;
  }

  private async open(ref: string) {
    const client = await this.connect(60 * 60_000);
    const calendar = this.owner(ref);
    const [object] = await within(client.fetchCalendarObjects({ calendar, objectUrls: [ref] }));
    if (typeof object?.data !== "string") throw new UserError("Den Termin gibt es in iCloud nicht mehr", 404);
    return { client, calendar, object: object as { url: string; etag?: string; data: string } };
  }

  private async put(client: DAVClient, calendar: DAVCalendar, object: { url: string; etag?: string }, data: string) {
    const res = await within(client.updateCalendarObject({ calendarObject: { url: object.url, etag: object.etag, data } }));
    this.changed(calendar.url);
    if (res.status === 412) throw new UserError("Der Termin wurde gerade woanders geändert, versuch es noch einmal", 409);
    if (res.status === 403) throw new UserError("Diesen Kalender darfst du nicht ändern");
    if (!res.ok) throw new UserError(`iCloud hat die Änderung nicht angenommen (${res.status})`, 502);
  }

  async update(ref: string, input: Partial<AppleEventInput>) {
    const { client, calendar, object } = await this.open(ref);
    if (input.day && isSeries(object.data)) throw new UserError("Tag und Uhrzeit einer Serie änderst du in der Kalender-App");
    await this.put(client, calendar, object, update(object.data, input));
  }

  /** Deletes the event, or only one day of a series. */
  async remove(ref: string, occurrence?: string) {
    const { client, calendar, object } = await this.open(ref);
    if (occurrence) {
      const data = dropOccurrence(object.data, occurrence);
      if (!data) throw new UserError("Diesen Tag gibt es in der Serie nicht mehr", 404);
      return this.put(client, calendar, object, data);
    }
    const res = await within(client.deleteCalendarObject({ calendarObject: { url: object.url, etag: object.etag } }));
    this.changed(calendar.url);
    if (res.status === 403) throw new UserError("Diesen Kalender darfst du nicht ändern");
    if (!res.ok && res.status !== 404) throw new UserError(`iCloud hat den Termin nicht gelöscht (${res.status})`, 502);
  }
}
