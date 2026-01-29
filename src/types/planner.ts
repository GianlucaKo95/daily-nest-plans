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
