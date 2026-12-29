export interface FamilyMember {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  isChild?: boolean;      // Distinguishes children from adults for routines
  birthYear?: number;     // Year of birth — only used for children
  isSchoolChild?: boolean; // Child aged 5+ attending school
  timetable?: Timetable;  // Weekly school timetable
}

export type WeekDay = "monday" | "tuesday" | "wednesday" | "thursday" | "friday";

export interface TimetableLesson {
  id: string;
  subject: string;       // e.g. "Mathe", "Deutsch"
  startTime: string;     // "08:00"
  endTime: string;       // "08:45"
  room?: string;         // optional room number
  teacher?: string;      // optional teacher name
}

export interface Timetable {
  monday:    TimetableLesson[];
  tuesday:   TimetableLesson[];
  wednesday: TimetableLesson[];
  thursday:  TimetableLesson[];
  friday:    TimetableLesson[];
}

export interface FamilySettings {
  familyPhoto?: string; // base64 family photo used as dashboard banner
  familyName?: string;
  holidayState?: string;          // selected Bundesland
  holidayLastSync?: string;       // last sync timestamp
  holidayIncludeSchool?: boolean;
  holidayIncludePublic?: boolean;
}

export type RecurrenceType = "none" | "daily" | "weekly" | "monthly" | "yearly";

export type EventType = "default" | "birthday" | "holiday";

export type RoutineTime = "morning" | "evening";

export type EventCategory = "Feiertage" | string; // "Feiertage" is system-reserved

export type ReminderOffset = "none" | "5min" | "15min" | "30min" | "1h" | "2h" | "1d" | "departure";

export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  endDate?: Date; // For multi-day events or overnight events
  assignedTo: string[]; // FamilyMember ids (multiple)
  recurrence: RecurrenceType;
  isAllDay: boolean;
  time?: string; // HH:mm format, only used when isAllDay is false
  endTime?: string; // HH:mm format, only used when isAllDay is false
  eventType?: EventType; // default or birthday
  birthYear?: number; // Year of birth, used for birthday events to calculate age
  source?: "holiday-sync" | "manual" | "google-calendar" | "caldav" | "apple"; // origin of the event
  category?: EventCategory; // "Feiertage" is locked / read-only
  reminder?: ReminderOffset; // push notification reminder offset
  location?: string;
  locationLat?: number;
  locationLng?: number;
  notes?: string;
  apple?: { ref: string; calendar: string; occurrence?: string; series?: boolean }; // where the event lives in iCloud
  isPrivate?: boolean;       // if true, only visible to assigned members
}

export interface Routine {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  assignedTo?: string; // FamilyMember id (child)
  routineTime: RoutineTime; // morning or evening
}

export interface ChildTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  assignedTo?: string; // FamilyMember id (child or adult)
  earnsStar?: boolean; // only true for children — adults don't earn stars
}

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  quantity?: number;
  assignedTo?: string; // FamilyMember id
  source?: "manual" | "meal"; // Where the item was added from
  sourceMealDate?: string; // ISO date string of the meal this item is for
  note?: string; // amount in words, "500 g"
  bring?: string; // amount last seen in Bring!, present once the entry was seen there
  sourceMealId?: string; // ID of the MealPlan this item belongs to
  addedAt?: string; // ISO timestamp when item was added
}

export interface StarHistory {
  date: string; // yyyy-MM-dd
  childId: string;
  morningTotal: number;
  morningCompleted: number;
  eveningTotal: number;
  eveningCompleted: number;
  bonus?: number; // stars from one-off tasks that were cleared from the list
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface MealIngredient {
  id: string;
  name: string;
  quantity?: string;
}

export interface MealNutrition {
  kcal:    number;
  protein: number; // g
  carbs:   number; // g
  fat:     number; // g
  fiber?:  number; // g
}

export interface MealPlan {
  id: string;
  date: Date;
  mealType: MealType;
  title: string;
  notes?: string;
  apple?: { ref: string; calendar: string; occurrence?: string; series?: boolean }; // where the event lives in iCloud
  assignedTo?: string; // FamilyMember id (who's cooking)
  ingredients?: MealIngredient[];
  nutrition?: MealNutrition; // per serving
}

export interface Reward {
  id: string;
  title: string;
  starCost: number;
  description?: string;
  emoji?: string;
}

export interface RewardRedemption {
  id: string;
  rewardId: string;
  childId: string;
  date: string; // yyyy-MM-dd
  starCost: number;
}

export type StickyNoteColor = "yellow" | "pink" | "blue" | "green" | "purple" | "orange";

export interface StickyNote {
  id: string;
  text: string;
  color: StickyNoteColor;
  createdAt: string;
  pinned?: boolean;
  posX?: number; // horizontal position in px within the pinboard
}

/** Setter that accepts a value or an updater, like React's setState. */
export type Updater<T> = (updater: T | ((prev: T) => T)) => void;
