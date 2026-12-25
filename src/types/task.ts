export type DayKey =
  | 'backlog'
  | 'mon'
  | 'tue'
  | 'wed'
  | 'thu'
  | 'fri'
  | 'sat'
  | 'sun';

export type Priority = 'high' | 'medium' | 'low';

export type ViewMode = 'week' | 'today' | 'all';

export interface Category {
  id: string;
  name: string;
  color: string;
}

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  day: DayKey;
  order: number;
  priority: Priority;
  categoryId: string;
  duration?: string;
  timeSlot?: string;
  subtasks: Subtask[];
  completed: boolean;
  createdAt: number;
  completedAt?: number;
}

export interface AppState {
  tasks: Task[];
  categories: Category[];
  theme: 'light' | 'dark';
  updatedAt?: number;
}

export interface SyncConfig {
  token: string;
  gistId: string | null;
  lastSyncedAt?: number;
}

export type SyncStatus = 'disconnected' | 'syncing' | 'synced' | 'error';
