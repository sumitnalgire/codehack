import {
  FilePlus2,
  ArrowRight,
  Trash2,
  FileCheck2,
  HelpCircle,
  FolderOpen,
  BarChart3,
} from 'lucide-react';
import { calculateReadiness } from '../lib/readiness';
import type { ProjectRecord } from '../lib/types';

interface DashboardViewProps {
  projects: ProjectRecord[];
  onNewAnalysis: () => void;
  onTrySample: () => void;
  onOpenProject: (project: ProjectRecord) => void;
  onDeleteProject: (project: ProjectRecord) => void;
  onViewAllProjects: () => void;
}

export function DashboardView({
  projects,
  onNewAnalysis,
  onTrySample,
  onOpenProject,
  onDeleteProject,
  onViewAllProjects,
}: DashboardViewProps) {
  const totalAnalyses = projects.length;
  const completedBriefs = projects.filter((p) => p.isCompleted).length;

  const projectReadinessList = projects.map((p) => ({
    project: p,
    readiness: calculateReadiness(p.analysis),
  }));

  const pendingClarifications = projectReadinessList.reduce(
    (sum, item) => sum + item.readiness.counts.unresolvedQuestions,
    0
  );

  const avgReadiness =
    totalAnalyses === 0
      ? null
      : Math.round(
          projectReadinessList.reduce((sum, item) => sum + item.readiness.overallScore, 0) /
            totalAnalyses
        );

  const statusCounts = {
    ready: projectReadinessList.filter((i) => i.readiness.overallScore >= 80).length,
    minor: projectReadinessList.filter(
      (i) => i.readiness.overallScore >= 60 && i.readiness.overallScore < 80
    ).length,
    clarification: projectReadinessList.filter(
      (i) => i.readiness.overallScore >= 40 && i.readiness.overallScore < 60
    ).length,
    incomplete: projectReadinessList.filter((i) => i.readiness.overallScore < 40).length,
  };

  const recentProjects = projectReadinessList
    .slice()
    .sort((a, b) => new Date(b.project.updatedAt).getTime() - new Date(a.project.updatedAt).getTime())
    .slice(0, 6);

  return (
    <div className="space-y-8 animate-view-enter">
      {/* Welcome Section */}
      <section className="flex flex-col justify-between gap-6 border-b border-slate-800/80 pb-8 md:flex-row md:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-cyan-400">Project Brief Intelligence</p>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-slate-50 text-balance sm:text-4xl">
            Turn vague client requests into ready-to-build briefs
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
            Analyze unstructured requirements, surface hidden ambiguity, prioritize client questions, and export structured project briefs from one workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onTrySample}
            className="rounded-lg border border-slate-700 bg-slate-800/60 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-slate-600 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap"
          >
            Load Sample Request
          </button>
          <button
            type="button"
            onClick={onNewAnalysis}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4 shrink-0" />
            New Project Analysis
          </button>
        </div>
      </section>

      {/* Real KPI Strip */}
      <section aria-label="Workspace summary metrics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border border-slate-800/80 bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Total analyses</span>
            <FolderOpen className="h-4 w-4 text-slate-500" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {totalAnalyses}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Saved in browser storage
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Completed briefs</span>
            <FileCheck2 className="h-4 w-4 text-emerald-400/90" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {completedBriefs}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Marked reviewed and finalized
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Pending clarifications</span>
            <HelpCircle className="h-4 w-4 text-amber-400/90" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {pendingClarifications}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            Unresolved client questions
          </p>
        </div>

        <div className="rounded-xl border border-slate-800/80 bg-[#111827] p-5">
          <div className="flex items-center justify-between text-xs font-medium text-slate-400">
            <span>Average readiness</span>
            <BarChart3 className="h-4 w-4 text-cyan-400/90" />
          </div>
          <p className="mt-3 font-mono text-3xl font-semibold text-slate-50 tabular-nums">
            {avgReadiness === null ? '—' : `${avgReadiness}%`}
          </p>
          <p className="mt-1.5 text-xs text-slate-500">
            {avgReadiness === null ? 'Run an analysis to calculate' : 'Weighted internal heuristic'}
          </p>
        </div>
      </section>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Projects */}
        <section className="rounded-xl border border-slate-800/80 bg-[#111827] xl:col-span-8">
          <div className="flex items-center justify-between border-b border-slate-800/80 px-6 py-4">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-100">
                Recent projects
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Reopen saved analyses to resolve questions or edit briefs.
              </p>
            </div>
            {totalAnalyses > 0 && (
              <button
                type="button"
                onClick={onViewAllProjects}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
              >
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {recentProjects.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-800 bg-[#0E1526] text-slate-500">
                <FolderOpen className="h-6 w-6" />
              </div>
              <h3 className="mt-4 font-display text-base font-semibold text-slate-100">
                No project analyses yet
              </h3>
              <p className="mt-1.5 max-w-md text-sm text-slate-400">
                Submit a client request to categorize requirements, catch vague language, and generate a structured project brief.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={onNewAnalysis}
                  className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 whitespace-nowrap"
                >
                  <FilePlus2 className="h-4 w-4" />
                  Start First Analysis
                </button>
                <button
                  type="button"
                  onClick={onTrySample}
                  className="rounded-lg border border-slate-700 bg-slate-800/50 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 whitespace-nowrap"
                >
                  Use Sample Request
                </button>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800/80 text-xs font-medium text-slate-400">
                    <th className="px-6 py-3 font-medium whitespace-nowrap">Project</th>
                    <th className="px-4 py-3 font-medium whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Open Qs</th>
                    <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Readiness</th>
                    <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Updated</th>
                    <th className="px-6 py-3 text-right font-medium whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {recentProjects.map(({ project, readiness }) => (
                    <tr
                      key={project.id}
                      className="transition-colors hover:bg-slate-800/35"
                    >
                      <td className="px-6 py-3.5">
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
                            {project.engine === 'gemini' ? 'Gemini AI' : 'Rule-based fallback'}
                          </p>
                        </button>
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap text-xs">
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
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-300 tabular-nums">
                        {readiness.counts.unresolvedQuestions}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs font-medium text-slate-100 tabular-nums">
                        {readiness.overallScore}%
                      </td>
                      <td className="px-4 py-3.5 text-right text-xs text-slate-400 whitespace-nowrap tabular-nums">
                        {new Date(project.updatedAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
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
                            onClick={() => onDeleteProject(project)}
                            aria-label={`Delete ${project.input.projectName}`}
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
        </section>

        {/* Project Readiness Overview */}
        <section className="rounded-xl border border-slate-800/80 bg-[#111827] p-6 xl:col-span-4">
          <h2 className="font-display text-base font-semibold text-slate-100">
            Readiness overview
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Distribution across {totalAnalyses} saved {totalAnalyses === 1 ? 'project' : 'projects'}.
          </p>

          {totalAnalyses === 0 ? (
            <div className="mt-8 rounded-lg border border-dashed border-slate-800 px-4 py-8 text-center">
              <p className="text-xs leading-relaxed text-slate-400">
                Readiness tiers populate automatically once you save your first analyzed project brief.
              </p>
            </div>
          ) : (
            <div className="mt-6 space-y-4">
              {[
                { label: 'Ready for Kickoff (80–100%)', count: statusCounts.ready, color: 'bg-emerald-400' },
                { label: 'Needs Minor Clarification (60–79%)', count: statusCounts.minor, color: 'bg-cyan-400' },
                { label: 'Clarification Required (40–59%)', count: statusCounts.clarification, color: 'bg-amber-400' },
                { label: 'Incomplete Brief (< 40%)', count: statusCounts.incomplete, color: 'bg-rose-400' },
              ].map((tier) => {
                const pct = totalAnalyses === 0 ? 0 : Math.round((tier.count / totalAnalyses) * 100);
                return (
                  <div key={tier.label}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300">{tier.label}</span>
                      <span className="font-mono text-slate-200 tabular-nums">
                        {tier.count}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className={`h-full rounded-full ${tier.color} transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-500">
            Scores combine requirement clarity (40%), missing-information coverage (30%), and resolved questions (30%). Internal heuristic only.
          </div>
        </section>
      </div>
    </div>
  );
}
