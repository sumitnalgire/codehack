import type { ProjectRecord } from './types';

const STORAGE_KEY = 'briefready_projects_v1';

export function loadProjects(): ProjectRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ProjectRecord =>
        item &&
        typeof item.id === 'string' &&
        item.input &&
        typeof item.input.projectName === 'string' &&
        item.analysis &&
        Array.isArray(item.analysis.requirements)
    );
  } catch {
    return [];
  }
}

export function saveProjects(projects: ProjectRecord[]): { ok: boolean; error?: string } {
  if (typeof window === 'undefined') return { ok: false, error: 'Storage unavailable.' };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: 'Browser local storage is full or unavailable. Export important projects as JSON.',
    };
  }
}

export function upsertProject(project: ProjectRecord): { projects: ProjectRecord[]; ok: boolean; error?: string } {
  const existing = loadProjects();
  const idx = existing.findIndex((p) => p.id === project.id);
  const updated =
    idx >= 0
      ? existing.map((p, i) => (i === idx ? project : p))
      : [project, ...existing];
  const res = saveProjects(updated);
  return { projects: res.ok ? updated : existing, ok: res.ok, error: res.error };
}

export function removeProject(id: string): { projects: ProjectRecord[]; ok: boolean; error?: string } {
  const existing = loadProjects();
  const updated = existing.filter((p) => p.id !== id);
  const res = saveProjects(updated);
  return { projects: res.ok ? updated : existing, ok: res.ok, error: res.error };
}
