export interface FamilyMember {
  id: string;
  name: string;
  color: string;
  avatar?: string;
}

export type RecurrenceType = "none" | "daily" | "weekly" | "monthly" | "yearly";

export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  assignedTo: string[]; // FamilyMember ids (multiple)
  recurrence: RecurrenceType;
  isAllDay: boolean;
  time?: string; // HH:mm format, only used when isAllDay is false
  endTime?: string; // HH:mm format, only used when isAllDay is false
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
  assignedTo?: string; // FamilyMember id
}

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
