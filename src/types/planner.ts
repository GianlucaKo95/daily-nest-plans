export interface FamilyMember {
  id: string;
  name: string;
  color: string;
  avatar?: string;
  isChild?: boolean; // Distinguishes children from adults for routines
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

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  quantity?: number;
  assignedTo?: string; // FamilyMember id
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
