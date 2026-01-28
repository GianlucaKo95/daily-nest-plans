export interface CalendarEvent {
  id: string;
  title: string;
  date: Date;
  color?: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  createdAt: Date;
}

export interface ShoppingItem {
  id: string;
  name: string;
  checked: boolean;
  quantity?: number;
}
