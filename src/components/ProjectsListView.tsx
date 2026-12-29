import { useState } from 'react';
import { Search, Trash2, Download, FilePlus2, FolderOpen } from 'lucide-react';
import { calculateReadiness } from '../lib/readiness';
import { downloadProjectJson } from '../lib/exportBrief';
import type { ProjectRecord } from '../lib/types';

interface ProjectsListViewProps {
  projects: ProjectRecord[];
  onNewAnalysis: () => void;
  onOpenProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
}

type StatusFilter = 'all' | 'completed' | 'ready' | 'needs-work';

export function ProjectsListView({
  projects,
  onNewAnalysis,
  onOpenProject,
  onDeleteProject,
}: ProjectsListViewProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');

  const enriched = projects
    .map((project) => ({
      project,
      readiness: calculateReadiness(project.analysis),
    }))
    .filter(({ project, readiness }) => {
      const q = query.trim().toLowerCase();
      if (q) {
        const hay = `${project.input.projectName} ${project.input.clientName} ${project.input.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filter === 'completed') return project.isCompleted;
      if (filter === 'ready') return readiness.overallScore >= 80;
      if (filter === 'needs-work') return readiness.overallScore < 80;
      return true;
    })
    .sort((a, b) => new Date(b.project.updatedAt).getTime() - new Date(a.project.updatedAt).getTime());

  return (
    <div className="space-y-6 animate-view-enter">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-cyan-400">Saved Projects</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Previous analyses
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            All saved project briefs stored locally in this browser.
          </p>
        </div>

        <button
          type="button"
          onClick={onNewAnalysis}
          className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="h-4 w-4" />
          New Project Analysis
        </button>
      </div>

      {/* Search & Segmented Filters */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <label htmlFor="project-search" className="sr-only">
            Search saved projects
          </label>
          <input
            id="project-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by project or client name..."
            className="w-full rounded-lg border border-slate-800 bg-[#111827] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
          />
        </div>

        <div
          role="group"
          aria-label="Filter projects by status"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0E1526] p-1"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'completed', label: 'Completed' },
              { id: 'ready', label: 'Ready (80%+)' },
              { id: 'needs-work', label: 'Needs Clarification' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-slate-800 text-slate-50'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-800/80 bg-[#111827]">
        {enriched.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <FolderOpen className="h-7 w-7 text-slate-600" />
            <h2 className="mt-3 font-display text-base font-semibold text-slate-100">
              {projects.length === 0 ? 'No saved projects yet' : 'No matching projects'}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-400">
              {projects.length === 0
                ? 'Run a requirement analysis and save it to reopen, edit, or export later.'
                : 'Try adjusting your search query or status filter.'}
            </p>
            {projects.length === 0 && (
              <button
                type="button"
                onClick={onNewAnalysis}
                className="mt-5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500"
              >
                Create First Analysis
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                  <th className="px-6 py-3 font-medium whitespace-nowrap">Project</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Engine</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Status</th>
                  <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Open Qs</th>
                  <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Readiness</th>
                  <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Updated</th>
                  <th className="px-6 py-3 text-right font-medium whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {enriched.map(({ project, readiness }) => (
                  <tr key={project.id} className="transition-colors hover:bg-slate-800/35">
                    <td className="px-6 py-4">
                      <button
                        type="button"
                        onClick={() => onOpenProject(project)}
                        className="group text-left focus-visible:outline-2 focus-visible:outline-cyan-400 rounded"
                      >
                        <p className="font-medium text-slate-100 group-hover:text-cyan-300 transition-colors">
                          {project.input.projectName}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {project.input.clientName.trim() || 'No client specified'}
                          <span aria-hidden="true"> · </span>
                          {readiness.counts.totalRequirements} requirements
                        </p>
                      </button>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-400 whitespace-nowrap">
                      {project.engine === 'gemini' ? 'Gemini AI' : 'Rule-based fallback'}
                    </td>
                    <td className="px-4 py-4 text-xs whitespace-nowrap">
                      <span
                        className={
                          project.isCompleted
                            ? 'text-emerald-400'
                            : readiness.overallScore >= 80
                              ? 'text-cyan-400'
                              : readiness.overallScore >= 60
                                ? 'text-amber-400'
                                : 'text-rose-400'
                        }
                      >
                        {project.isCompleted ? 'Completed' : readiness.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {readiness.counts.unresolvedQuestions}
                    </td>
                    <td className="px-4 py-4 text-right font-mono text-xs font-medium text-slate-100 tabular-nums">
                      {readiness.overallScore}%
                    </td>
                    <td className="px-4 py-4 text-right text-xs text-slate-400 whitespace-nowrap tabular-nums">
                      {new Date(project.updatedAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProject(project)}
                          aria-label={`Open ${project.input.projectName}`}
                          className="rounded-md px-2.5 py-1 text-xs font-medium text-cyan-400 hover:bg-slate-800 hover:text-cyan-300"
                        >
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadProjectJson(project)}
                          aria-label={`Export JSON for ${project.input.projectName}`}
                          title="Export JSON"
                          className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteProject(project)}
                          aria-label={`Delete ${project.input.projectName}`}
                          title="Delete project"
                          className="rounded-md p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
