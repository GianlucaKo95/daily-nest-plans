/**
 * German public holidays + school holidays by Bundesland
 * Public holidays: fixed + moveable (Easter-based)
 * School holidays: sourced from ferien-api.de (free, no API key)
 */

export interface Holiday {
  name: string;
  date: string;       // yyyy-MM-dd
  endDate?: string;   // for multi-day school holidays
  isSchoolHoliday: boolean;
  state?: string;
}

// ── Easter calculation (Gauss algorithm) ─────────────────────────────────────
function easterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day   = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

function addDaysToDate(date: Date, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return formatDate(d);
}

function formatDate(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

// ── National public holidays (all Bundesländer) ───────────────────────────────
export function getPublicHolidays(year: number, state?: string): Holiday[] {
  const easter = easterSunday(year);
  const holidays: Holiday[] = [
    { name: "Neujahr",                        date: `${year}-01-01`, isSchoolHoliday: false },
    { name: "Karfreitag",                      date: addDaysToDate(easter, -2), isSchoolHoliday: false },
    { name: "Ostersonntag",                    date: formatDate(easter), isSchoolHoliday: false },
    { name: "Ostermontag",                     date: addDaysToDate(easter, 1), isSchoolHoliday: false },
    { name: "Tag der Arbeit",                  date: `${year}-05-01`, isSchoolHoliday: false },
    { name: "Christi Himmelfahrt",             date: addDaysToDate(easter, 39), isSchoolHoliday: false },
    { name: "Pfingstsonntag",                  date: addDaysToDate(easter, 49), isSchoolHoliday: false },
    { name: "Pfingstmontag",                   date: addDaysToDate(easter, 50), isSchoolHoliday: false },
    { name: "Tag der Deutschen Einheit",       date: `${year}-10-03`, isSchoolHoliday: false },
    { name: "1. Weihnachtstag",                date: `${year}-12-25`, isSchoolHoliday: false },
    { name: "2. Weihnachtstag",                date: `${year}-12-26`, isSchoolHoliday: false },
  ];

  // State-specific holidays
  if (state) {
    const s = state.toLowerCase();
    // Heilige Drei Könige
    if (["bw","by","st"].some(x => s.includes(x))) {
      holidays.push({ name: "Heilige Drei Könige", date: `${year}-01-06`, isSchoolHoliday: false });
    }
    // Fronleichnam
    if (["bw","by","he","nw","rp","sl","sn","th"].some(x => s.includes(x))) {
      holidays.push({ name: "Fronleichnam", date: addDaysToDate(easter, 60), isSchoolHoliday: false });
    }
    // Mariä Himmelfahrt
    if (["by","sl"].some(x => s.includes(x))) {
      holidays.push({ name: "Mariä Himmelfahrt", date: `${year}-08-15`, isSchoolHoliday: false });
    }
    // Reformationstag
    if (["bb","hb","hh","mv","ni","sn","st","sh","th"].some(x => s.includes(x))) {
      holidays.push({ name: "Reformationstag", date: `${year}-10-31`, isSchoolHoliday: false });
    }
    // Allerheiligen
    if (["bw","by","nw","rp","sl"].some(x => s.includes(x))) {
      holidays.push({ name: "Allerheiligen", date: `${year}-11-01`, isSchoolHoliday: false });
    }
    // Buß- und Bettag (only Sachsen)
    if (s.includes("sachsen") || s === "sn") {
      // Wednesday before Nov 23
      const nov23 = new Date(year, 10, 23);
      const dow = nov23.getDay();
      const offset = dow >= 3 ? dow - 3 : dow + 4;
      holidays.push({ name: "Buß- und Bettag", date: addDaysToDate(nov23, -offset), isSchoolHoliday: false });
    }
    // Internationaler Frauentag (Berlin, MV)
    if (["berlin","mv"].some(x => s.includes(x))) {
      holidays.push({ name: "Internationaler Frauentag", date: `${year}-03-08`, isSchoolHoliday: false });
    }
  }

  return holidays.sort((a, b) => a.date.localeCompare(b.date));
}

// ── School holidays via ferien-api.de ────────────────────────────────────────
const STATE_CODES: Record<string, string> = {
  "Baden-Württemberg": "BW", "Bayern": "BY", "Berlin": "BE",
  "Brandenburg": "BB", "Bremen": "HB", "Hamburg": "HH",
  "Hessen": "HE", "Mecklenburg-Vorpommern": "MV", "Niedersachsen": "NI",
  "Nordrhein-Westfalen": "NW", "Rheinland-Pfalz": "RP", "Saarland": "SL",
  "Sachsen": "SN", "Sachsen-Anhalt": "ST", "Schleswig-Holstein": "SH",
  "Thüringen": "TH",
};

export const GERMAN_STATES = Object.keys(STATE_CODES);

export async function fetchSchoolHolidays(
  stateCode: string,
  year: number
): Promise<Holiday[]> {
  try {
    const res = await fetch(
      `https://ferien-api.de/api/v1/holidays/${stateCode}/${year}`
    );
    if (!res.ok) return [];
    const data = await res.json();

    return (data as Array<{ name: string; start: string; end: string }>).map((h) => ({
      name:            formatHolidayName(h.name),
      date:            h.start.slice(0, 10),
      endDate:         h.end.slice(0, 10),
      isSchoolHoliday: true,
    }));
  } catch {
    return [];
  }
}

function formatHolidayName(raw: string): string {
  // ferien-api returns e.g. "herbstferien" → "Herbstferien"
  return raw.charAt(0).toUpperCase() + raw.slice(1).replace(/ferien$/, "ferien");
}

export function getStateCode(stateName: string): string {
  return STATE_CODES[stateName] ?? stateName.toUpperCase().slice(0, 2);
}
