/** Versioned, browser-only storage for this synthetic portfolio demo. */
export const STORAGE_KEY = 'flowboard.workspace.v1';
export const STATUSES = ['Backlog', 'In Progress', 'Review', 'Done'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export type Status = typeof STATUSES[number];
export type Priority = typeof PRIORITIES[number];
export interface Task { id: number; title: string; project: string; assignee: string; status: Status; priority: Priority; }
export interface Workspace { tasks: Task[]; query: string; project: string; }
export type StorageStatus = 'ready' | 'saved' | 'recovered' | 'unavailable';

const SEED: readonly Task[] = [
  { id: 1, title: 'Create onboarding analytics', project: 'Growth OS', assignee: 'AM', status: 'Backlog', priority: 'High' },
  { id: 2, title: 'Polish empty states', project: 'FlowBoard', assignee: 'SK', status: 'Backlog', priority: 'Medium' },
  { id: 3, title: 'Build activity timeline', project: 'FlowBoard', assignee: 'TB', status: 'In Progress', priority: 'High' },
  { id: 4, title: 'Improve keyboard navigation', project: 'Design System', assignee: 'AM', status: 'In Progress', priority: 'Medium' },
  { id: 5, title: 'Review billing workflow', project: 'Growth OS', assignee: 'SK', status: 'Review', priority: 'High' },
  { id: 6, title: 'Launch responsive dashboard', project: 'FlowBoard', assignee: 'TB', status: 'Done', priority: 'High' }
];

export function newWorkspace(): Workspace {
  return { tasks: SEED.map(task => ({ ...task })), query: '', project: '' };
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function boundedText(value: unknown, limit: number): value is string {
  return typeof value === 'string' && value.length <= limit && !!value.trim();
}
function parseTasks(value: unknown): Task[] | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > 1000) return null;
  const ids = new Set<number>();
  const result: Task[] = [];
  for (const task of value) {
    if (!isObject(task)) return null;
    const { id, title, project, assignee, status, priority } = task;
    if (typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 || ids.has(id) ||
        !boundedText(title, 100) || !boundedText(project, 100) || !boundedText(assignee, 30) ||
        !STATUSES.includes(status as Status) || !PRIORITIES.includes(priority as Priority)) return null;
    ids.add(id);
    result.push({ id, title, project, assignee, status: status as Status, priority: priority as Priority });
  }
  return result;
}

export function readWorkspace(): { workspace: Workspace; status: StorageStatus } {
  const fallback = newWorkspace();
  let raw: string | null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return { workspace: fallback, status: 'unavailable' };
  }
  if (raw === null) return { workspace: fallback, status: 'ready' };
  try {
    const data: unknown = JSON.parse(raw);
    if (!isObject(data) || data['version'] !== 1) return { workspace: fallback, status: 'recovered' };
    const tasks = parseTasks(data['tasks']);
    if (!tasks) return { workspace: fallback, status: 'recovered' };
    const query = typeof data['query'] === 'string' && data['query'].length <= 200 ? data['query'] : '';
    const project = typeof data['project'] === 'string' && tasks.some(task => task.project === data['project']) ? data['project'] : '';
    const recovered = query !== data['query'] || project !== data['project'];
    return { workspace: { tasks, query, project }, status: recovered ? 'recovered' : 'saved' };
  } catch {
    return { workspace: fallback, status: 'recovered' };
  }
}

export function saveWorkspace(workspace: Workspace): StorageStatus {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...workspace }));
    return 'saved';
  } catch {
    return 'unavailable';
  }
}
