export interface FamilyMember {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  isChild?: boolean; // Distinguishes children from adults for routines
  birthDate?: string; // ISO date (yyyy-MM-dd), used to calculate age (mainly for children)
}

export interface FamilySettings {
  familyPhoto?: string; // base64 family photo used as dashboard banner
  familyName?: string;
}

export type RecurrenceType = "none" | "daily" | "weekly" | "monthly" | "yearly";

export type EventType = "default" | "birthday";

export type RoutineTime = "morning" | "evening";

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
}

export interface Routine {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  assignedTo?: string; // FamilyMember id (child)
  routineTime: RoutineTime; // morning or evening
}

// Keep Task as alias for backward compatibility with localStorage
export type Task = Routine;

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
  sourceMealId?: string; // ID of the MealPlan this item belongs to
}

export interface StarHistory {
  date: string; // yyyy-MM-dd
  childId: string;
  morningTotal: number;
  morningCompleted: number;
  eveningTotal: number;
  eveningCompleted: number;
}

export type MealType = "breakfast" | "lunch" | "dinner" | "snack";

export interface MealIngredient {
  id: string;
  name: string;
  quantity?: string;
}

export interface MealPlan {
  id: string;
  date: Date;
  mealType: MealType;
  title: string;
  notes?: string;
  assignedTo?: string; // FamilyMember id (who's cooking)
  ingredients?: MealIngredient[];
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
