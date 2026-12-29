/** The day of a child in pictures and in sentences that can be read aloud. */
import { format } from "date-fns";
import { de } from "date-fns/locale";
import type { CalendarEvent, FamilyMember, MealPlan, MealType } from "@/types/planner";
import { getEventDisplayTitle, hoursOnDay, isHolidayEvent } from "@/lib/eventUtils";
import { eventsOn } from "@/lib/upNext";

const PICTURES: [RegExp, string][] = [
  [/zähne ?putzen|zahnbürste/, "🪥"], [/geburtstag|(?<!\p{L})party/u, "🎂"], [/zahnarzt|zähne|zahn/, "🦷"], [/arzt|ärzt|praxis|impf|u-?untersuchung|krankenhaus/, "🩺"],
  [/schwimm|hallenbad|freibad/, "🏊"], [/baden|badewanne|dusch/, "🛁"], [/fu(ß|ss)ball/, "⚽"], [/basketball/, "🏀"], [/handball/, "🤾"], [/tennis/, "🎾"],
  [/schlittschuh|eislauf|eishalle/, "⛸️"], [/schlitten|rodel/, "🛷"], [/(?<!\p{L})ski/u, "⛷️"], [/judo|karate|taekwondo/, "🥋"],
  [/turn|gymnast|sport|yoga/, "🤸"], [/tanz|ballett/, "💃"], [/reit|pferd|pony/, "🐴"], [/klettern|boulder/, "🧗"], [/fahrrad|laufrad/, "🚲"],
  [/musik|flöte|klavier|gitarre|instrument|singen|chor/, "🎵"], [/malen|basteln|kunst/, "🎨"], [/lesen|vorlese|bücherei|bibliothek|buch/, "📚"],
  [/kita|kindergarten|krippe|tagesmutter/, "🧸"], [/schule|hausaufgaben|unterricht|ranzen/, "🎒"], [/zoo|tierpark/, "🦁"], [/bauernhof/, "🐮"],
  [/spielplatz/, "🛝"], [/spiel|verabred|besuch|freund/, "🧩"], [/kino|film/, "🎬"], [/theater|puppen/, "🎭"], [/zirkus/, "🎪"], [/kirmes|freizeitpark|jahrmarkt/, "🎡"],
  [/museum/, "🦖"], [/urlaub|strand|meer/, "🏖️"], [/flug/, "✈️"], [/zug|bahnhof/, "🚆"], [/(?<!\p{L})bus/u, "🚌"], [/ausflug|wandern|wald/, "🌳"],
  [/fris(ö|eu)r|haare/, "💇"], [/einkauf/, "🛒"], [/kirche|taufe/, "⛪"], [/weihnacht|nikolaus|advent/, "🎄"], [/ostern/, "🐣"], [/silvester|neujahr/, "🎆"],
  [/karneval|fasching|halloween/, "🎃"], [/ferien/, "🌞"], [/(?<!\p{L})oma(?!\p{L})|großmutter|(?<!\p{L})nonna/u, "👵"], [/(?<!\p{L})opa(?!\p{L})|großvater|(?<!\p{L})nonno/u, "👴"],
  [/homeoffice|arbeit/, "💻"], [/schlafanzug|bett|schlafen/, "🛏️"], [/anziehen|kleid/, "👕"], [/aufräum/, "🧺"], [/tisch|abräum|decken/, "🍽️"],
  [/händ|waschen/, "🧼"], [/kämm|bürst/, "🪮"], [/toilette|töpfchen/, "🚽"], [/füttern|hund/, "🐶"], [/katze/, "🐱"], [/jacke|schuh/, "👟"],
];
const FOOD: [RegExp, string][] = [
  [/nudel|spaghetti|pasta|lasagne/, "🍝"], [/pizza/, "🍕"], [/suppe|eintopf/, "🍲"], [/pfannkuchen|waffel|crêpe/, "🥞"], [/reis|risotto|curry/, "🍛"],
  [/burger/, "🍔"], [/pommes/, "🍟"], [/fisch|lachs/, "🐟"], [/hähnchen|huhn|hühn/, "🍗"], [/salat/, "🥗"], [/kartoffel/, "🥔"], [/müsli|porridge|haferflocken/, "🥣"],
  [/ei(er)?(?!\p{L})|omelett/u, "🍳"], [/brot|toast|brötchen/, "🍞"], [/wurst|würstchen/, "🌭"], [/raclette|käse/, "🧀"], [/obst|apfel/, "🍎"], [/joghurt/, "🥛"], [/kuchen/, "🍰"], [/fleisch|steak|schnitzel/, "🥩"],
];

/** An emoji in the title wins, so parents can choose the picture themselves. */
export function pictureFor(title: string, kind: "event" | "meal" | "routine" = "event"): string {
  const own = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*/u.exec(title);
  if (own) return own[0];
  const t = title.toLowerCase();
  const found = (kind === "meal" ? FOOD : PICTURES).find(([pattern]) => pattern.test(t));
  return found?.[1] ?? { event: "⭐", meal: "🍽️", routine: "👍" }[kind];
}

/** Without the pictures, a voice would read them out ("Geburtstagskuchen Oma Inge"). */
export const wordsOf = (title: string) =>
  title.replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, "").replace(/\s+/g, " ").trim() || "etwas Schönes";

const HOURS = ["zwölf", "eins", "zwei", "drei", "vier", "fünf", "sechs", "sieben", "acht", "neun", "zehn", "elf"];

/** "um halb vier am Nachmittag", the way one tells a child. */
export function spokenTime(hour: number): string {
  const minutes = Math.round(hour * 60);
  const h = Math.floor(minutes / 60) % 24, m = minutes % 60;
  const name = (x: number) => HOURS[x % 12];
  const part = h < 5 ? "in der Nacht" : h < 10 ? "am Morgen" : h < 12 ? "am Vormittag" : h < 14 ? "am Mittag" : h < 18 ? "am Nachmittag" : "am Abend";
  const full = h % 12 === 1 ? "ein" : name(h);
  const clock = m === 0 ? `${full} Uhr` : m === 15 ? `Viertel nach ${name(h)}` : m === 30 ? `halb ${name(h + 1)}` : m === 45 ? `Viertel vor ${name(h + 1)}` : `${full} Uhr ${m}`;
  return `um ${clock} ${part}`;
}

export interface KidsItem {
  id: string;
  picture: string;
  title: string;
  /** Hours of the day. Missing for what lasts all day. */
  from?: number;
  to?: number;
  meal?: boolean;
  others: string[]; // ids of the people who come along
  spoken: string;
}

const MEALS: Record<MealType, { from: number; to: number; name: string }> = {
  breakfast: { from: 7, to: 9, name: "Frühstück" }, lunch: { from: 12, to: 13.5, name: "Mittagessen" },
  snack: { from: 15, to: 16, name: "Snack" }, dinner: { from: 18, to: 19.5, name: "Abendessen" },
};

export function kidsDay(child: FamilyMember, day: Date, events: CalendarEvent[], meals: MealPlan[], members: FamilyMember[]): KidsItem[] {
  const nameOf = (id: string) => members.find((m) => m.id === id)?.name;
  const allDay: KidsItem[] = [], timed: KidsItem[] = [];

  for (const e of eventsOn(events, day)) {
    const holiday = isHolidayEvent(e);
    const birthday = e.eventType === "birthday";
    if (!holiday && !birthday && !e.assignedTo.includes(child.id)) continue;
    const span = hoursOnDay(e, day);
    const others = holiday || birthday ? [] : e.assignedTo.filter((id) => id !== child.id && nameOf(id));
    const title = wordsOf(getEventDisplayTitle(e, day.getFullYear()));
    const company = others.length ? `, zusammen mit ${others.map(nameOf).join(" und ")}` : "";
    const item = { id: e.id, title, others, picture: birthday ? "🎂" : pictureFor(e.title) };
    if (span) timed.push({ ...item, ...span, spoken: `${capital(spokenTime(span.from))}: ${title}${company}.` });
    else {
      const own = birthday && e.assignedTo.includes(child.id) && samePersonName(e.title, child.name);
      allDay.push({ ...item, spoken: own ? `Alles Gute zum Geburtstag, ${child.name}!` : `${title}${company}.` });
    }
  }
  for (const m of meals) {
    if (new Date(m.date).toDateString() !== day.toDateString()) continue;
    const { name, ...span } = MEALS[m.mealType];
    const title = wordsOf(m.title);
    timed.push({ id: m.id, title, picture: pictureFor(m.title, "meal"), meal: true, others: [], ...span, spoken: `Zum ${name} gibt es ${title}.` });
  }
  return [...allDay, ...timed.sort((a, b) => a.from! - b.from!)];
}

const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const samePersonName = (title: string, name: string) => title.toLowerCase().split(/\s+/).includes(name.toLowerCase());

export interface Sentence { text: string; itemId?: string }

/** What is read aloud. Things that are over are left out. */
export function story(child: FamilyMember, day: Date, items: KidsItem[], now: Date | null): Sentence[] {
  const hour = now ? now.getHours() + now.getMinutes() / 60 : 0;
  const ahead = items.filter((i) => i.to === undefined || i.to > hour);
  const appointments = ahead.filter((i) => i.from !== undefined && !i.meal);
  return [
    { text: `Hallo ${child.name}! ${now ? "Heute" : "Morgen"} ist ${format(day, "EEEE", { locale: de })}.` },
    ...ahead.map((i) => ({
      itemId: i.id,
      text: now && i.from !== undefined && i.from <= hour && !i.meal ? `Jetzt gerade: ${i.title}.` : i.spoken,
    })),
    ...(appointments.length === 0 ? [{ text: now ? "Heute hast du keine Termine mehr." : "Morgen hast du keine Termine." }] : []),
  ];
}
