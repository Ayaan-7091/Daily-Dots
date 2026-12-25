import { AppState, SyncConfig } from '../types/task';

const SYNC_CONFIG_KEY = 'daily-dots-sync-v1';
const GIST_FILENAME = 'daily-dots-sync.json';
const GITHUB_API = 'https://api.github.com';

export interface GistPayload {
  tasks: AppState['tasks'];
  categories: AppState['categories'];
  updatedAt: number;
}

export function loadSyncConfig(): SyncConfig {
  try {
    const raw = localStorage.getItem(SYNC_CONFIG_KEY);
    if (!raw) return { token: '', gistId: null };
    const parsed = JSON.parse(raw) as Partial<SyncConfig>;
    return {
      token: typeof parsed.token === 'string' ? parsed.token : '',
      gistId: typeof parsed.gistId === 'string' ? parsed.gistId : null,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'number' ? parsed.lastSyncedAt : undefined,
    };
  } catch {
    return { token: '', gistId: null };
  }
}

export function saveSyncConfig(config: SyncConfig): void {
  try {
    localStorage.setItem(SYNC_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearSyncConfig(): void {
  try {
    localStorage.removeItem(SYNC_CONFIG_KEY);
  } catch {
    // Ignore
  }
}

function githubHeaders(token: string): HeadersInit {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'Content-Type': 'application/json',
  };
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { message?: string };
    if (res.status === 401) return 'Invalid or expired GitHub token.';
    if (res.status === 403) return data.message || 'Token lacks gist permission or rate limit reached.';
    if (res.status === 404) return 'Gist not found. Check your Gist ID or clear it to auto-detect.';
    return data.message || `GitHub API error (${res.status})`;
  } catch {
    return `GitHub API error (${res.status})`;
  }
}

/**
 * Searches the user's gists for an existing Daily Dots sync file.
 */
export async function findDailyDotsGist(token: string): Promise<string | null> {
  const res = await fetch(`${GITHUB_API}/gists?per_page=50`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  const gists = (await res.json()) as Array<{
    id: string;
    files?: Record<string, unknown>;
  }>;
  const match = gists.find((g) => g.files && GIST_FILENAME in g.files);
  return match ? match.id : null;
}

/**
 * Fetches tasks and categories from a specific Gist.
 */
export async function pullFromGist(
  token: string,
  gistId: string
): Promise<GistPayload> {
  const res = await fetch(`${GITHUB_API}/gists/${gistId}`, {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }
  const gist = (await res.json()) as {
    files?: Record<string, { content?: string }>;
  };
  const file = gist.files?.[GIST_FILENAME];
  if (!file?.content) {
    throw new Error(`File "${GIST_FILENAME}" not found in this Gist.`);
  }
  const parsed = JSON.parse(file.content) as Partial<GistPayload>;
  if (!Array.isArray(parsed.tasks) || !Array.isArray(parsed.categories)) {
    throw new Error('Gist data format is invalid.');
  }
  return {
    tasks: parsed.tasks,
    categories: parsed.categories,
    updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
  };
}

/**
 * Creates or updates the Daily Dots private Gist and returns its Gist ID.
 */
export async function pushToGist(
  token: string,
  gistId: string | null,
  state: AppState
): Promise<{ gistId: string; updatedAt: number }> {
  const updatedAt = state.updatedAt ?? Date.now();
  const payload: GistPayload = {
    tasks: state.tasks,
    categories: state.categories,
    updatedAt,
  };

  let targetId = gistId;
  if (!targetId) {
    targetId = await findDailyDotsGist(token);
  }

  const body = JSON.stringify({
    description: 'Daily Dots — Weekly Task Board Sync',
    public: false,
    files: {
      [GIST_FILENAME]: {
        content: JSON.stringify(payload, null, 2),
      },
    },
  });

  const url = targetId ? `${GITHUB_API}/gists/${targetId}` : `${GITHUB_API}/gists`;
  const method = targetId ? 'PATCH' : 'POST';

  const res = await fetch(url, {
    method,
    headers: githubHeaders(token),
    body,
  });

  if (!res.ok) {
    throw new Error(await parseErrorMessage(res));
  }

  const result = (await res.json()) as { id: string };
  return { gistId: result.id, updatedAt };
}
