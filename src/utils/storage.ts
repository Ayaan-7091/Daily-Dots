import { INITIAL_CATEGORIES, INITIAL_TASKS } from '../data/initialData';
import { AppState, Task } from '../types/task';
import { getMondayOfWeek, getTodayKey, migrateTaskDayKey } from './dates';

const STORAGE_KEY = 'daily-dots-state-v1';

export function migrateTasks(tasks: Task[]): Task[] {
  const monday = getMondayOfWeek(new Date());
  return tasks.map((t) => ({
    ...t,
    day: migrateTaskDayKey(t.day, monday),
  }));
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return {
        tasks: INITIAL_TASKS,
        categories: INITIAL_CATEGORIES,
        theme: 'light',
      };
    }
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      tasks: Array.isArray(parsed.tasks) ? migrateTasks(parsed.tasks) : INITIAL_TASKS,
      categories:
        Array.isArray(parsed.categories) && parsed.categories.length > 0
          ? parsed.categories
          : INITIAL_CATEGORIES,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : undefined,
    };
  } catch {
    return {
      tasks: INITIAL_TASKS,
      categories: INITIAL_CATEGORIES,
      theme: 'light',
    };
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function getTodayDayKey(): string {
  return getTodayKey();
}
