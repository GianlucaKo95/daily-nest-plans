/** What the server in the add-on and the app tell each other about Apple calendars. */

export type AppleReminder = "5min" | "15min" | "30min" | "1h" | "2h" | "1d";

/** One occurrence of an event, times as on a clock in Germany. */
export interface AppleEvent {
  ref: string; // address of the calendar object
  calendar: string; // address of the calendar
  title: string;
  day: string; // yyyy-MM-dd
  time?: string; // HH:mm, missing for all-day events
  endDay: string; // last day, included
  endTime?: string;
  location?: string;
  lat?: number;
  lng?: number;
  people?: string[]; // member ids, missing if the event was created elsewhere
  isPrivate?: boolean;
  reminder?: AppleReminder;
  series?: boolean;
  since?: number; // year in which a series begins
  birthYear?: number; // entered in the app
  occurrence?: string; // names this day within its series
}

export interface AppleEventInput {
  title: string;
  day: string;
  time?: string;
  endDay: string;
  endTime?: string;
  location?: string;
  lat?: number;
  lng?: number;
  people: string[];
  isPrivate?: boolean;
  birthYear?: number;
  reminder?: AppleReminder;
  recurrence?: "none" | "daily" | "weekly" | "monthly" | "yearly";
}

export interface AppleCalendarInfo {
  url: string;
  name: string;
  color?: string;
  hidden: boolean;
  people: string[]; // for events that do not say who they are for
  birthdays: boolean; // every entry is a birthday
}

export interface AppleStatus { user: string; calendars: AppleCalendarInfo[]; target?: string }
export interface BringStatus { email: string; listUuid: string; lists: { listUuid: string; name: string }[] }
export interface ConnectionStatus { bring: BringStatus | null; apple: { user: string } | null; ai?: boolean }
