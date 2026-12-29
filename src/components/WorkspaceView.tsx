import { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft,
  Save,
  Download,
  Copy,
  FileDown,
  FileJson,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Search,
  ChevronDown,
  Plus,
  Check,
  Info,
  Quote,
} from 'lucide-react';
import { calculateReadiness } from '../lib/readiness';
import {
  downloadProjectJson,
  downloadProjectPdf,
  formatBriefAsText,
} from '../lib/exportBrief';
import { ReadinessPanel } from './ReadinessPanel';
import { StructuredBriefEditor } from './StructuredBriefEditor';
import { HighlightedText } from './HighlightedText';
import type {
  ClarificationQuestion,
  PriorityLevel,
  ProjectRecord,
  RequirementCategory,
  StructuredBrief,
} from '../lib/types';

type WorkspaceTab = 'readiness' | 'requirements' | 'vague' | 'questions' | 'brief' | 'source';

interface WorkspaceViewProps {
  project: ProjectRecord;
  isSaved: boolean;
  isDirty: boolean;
  onBack: () => void;
  onUpdateProject: (updated: ProjectRecord) => void;
  onSaveProject: () => void;
  onDeleteProject: () => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

export function WorkspaceView({
  project,
  isSaved,
  isDirty,
  onBack,
  onUpdateProject,
  onSaveProject,
  onDeleteProject,
  onNotify,
}: WorkspaceViewProps) {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('readiness');
  const [reqFilter, setReqFilter] = useState<'all' | RequirementCategory>('all');
  const [reqSearch, setReqSearch] = useState('');
  const [exportOpen, setExportOpen] = useState(false);
  const [newQuestionText, setNewQuestionText] = useState('');
  const [newQuestionPriority, setNewQuestionPriority] = useState<PriorityLevel>('medium');
  const exportRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const readiness = calculateReadiness(project.analysis);

  const tabs: Array<{ id: WorkspaceTab; label: string; count?: number }> = [
    { id: 'readiness', label: 'Readiness' },
    { id: 'requirements', label: 'Requirements', count: readiness.counts.totalRequirements },
    { id: 'vague', label: 'Vague Language', count: readiness.counts.vagueTerms },
    { id: 'questions', label: 'Questions', count: readiness.counts.unresolvedQuestions },
    { id: 'brief', label: 'Project Brief' },
    { id: 'source', label: 'Original Input' },
  ];

  const handleToggleQuestion = (id: string) => {
    const nextQuestions = project.analysis.clarificationQuestions.map((q) =>
      q.id === id ? { ...q, resolved: !q.resolved } : q
    );
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      analysis: { ...project.analysis, clarificationQuestions: nextQuestions },
    });
  };

  const handleQuestionAnswer = (id: string, answer: string) => {
    const nextQuestions = project.analysis.clarificationQuestions.map((q) =>
      q.id === id ? { ...q, answer } : q
    );
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      analysis: { ...project.analysis, clarificationQuestions: nextQuestions },
    });
  };

  const handleAddQuestion = () => {
    const trimmed = newQuestionText.trim();
    if (!trimmed) return;
    const newItem: ClarificationQuestion = {
      id: `q-custom-${Date.now()}`,
      priority: newQuestionPriority,
      question: trimmed,
      context: 'Added manually during project review.',
      resolved: false,
    };
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      analysis: {
        ...project.analysis,
        clarificationQuestions: [newItem, ...project.analysis.clarificationQuestions],
        structuredBrief: {
          ...project.analysis.structuredBrief,
          clarificationQuestions: [
            `[${newQuestionPriority.toUpperCase()}] ${trimmed}`,
            ...project.analysis.structuredBrief.clarificationQuestions,
          ],
        },
      },
    });
    setNewQuestionText('');
    onNotify('success', 'Clarification question added.');
  };

  const handleRequirementNote = (id: string, note: string) => {
    const nextReqs = project.analysis.requirements.map((r) =>
      r.id === id ? { ...r, userNote: note } : r
    );
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      analysis: { ...project.analysis, requirements: nextReqs },
    });
  };

  const handleBriefChange = (nextBrief: StructuredBrief) => {
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      analysis: { ...project.analysis, structuredBrief: nextBrief },
    });
  };

  const handleToggleCompleted = () => {
    onUpdateProject({
      ...project,
      updatedAt: new Date().toISOString(),
      isCompleted: !project.isCompleted,
    });
  };

  const handleCopyBrief = async () => {
    setExportOpen(false);
    const text = formatBriefAsText(project);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'Structured brief copied to clipboard.');
    } catch {
      onNotify('error', 'Clipboard access was blocked by the browser.');
    }
  };

  const handleExportPdf = () => {
    setExportOpen(false);
    try {
      downloadProjectPdf(project);
      onNotify('success', 'PDF project brief downloaded.');
    } catch {
      onNotify('error', 'Could not generate PDF export.');
    }
  };

  const handleExportJson = () => {
    setExportOpen(false);
    try {
      downloadProjectJson(project);
      onNotify('success', 'Project JSON exported.');
    } catch {
      onNotify('error', 'Could not export JSON file.');
    }
  };

  const filteredRequirements = project.analysis.requirements.filter((r) => {
    if (reqFilter !== 'all' && r.category !== reqFilter) return false;
    const q = reqSearch.trim().toLowerCase();
    if (!q) return true;
    const hay = `${r.title} ${r.sourceQuote ?? ''} ${r.rationale} ${r.suggestion}`.toLowerCase();
    return hay.includes(q);
  });

  const groupedQuestions: Record<PriorityLevel, ClarificationQuestion[]> = {
    high: project.analysis.clarificationQuestions.filter((q) => q.priority === 'high'),
    medium: project.analysis.clarificationQuestions.filter((q) => q.priority === 'medium'),
    low: project.analysis.clarificationQuestions.filter((q) => q.priority === 'low'),
  };

  return (
    <div className="space-y-6 animate-view-enter">
      {/* Workspace Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-5 xl:flex-row xl:items-start">
        <div className="min-w-0 space-y-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-cyan-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to projects
          </button>

          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            {project.input.projectName}
          </h1>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
            <span>{project.input.clientName.trim() || 'Client unspecified'}</span>
            <span aria-hidden="true">·</span>
            <span className={project.engine === 'gemini' ? 'text-cyan-300' : 'text-amber-300'}>
              {project.engine === 'gemini' ? 'Gemini AI' : 'Rule-based fallback'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums text-slate-300">
              {readiness.overallScore}% readiness ({readiness.status})
            </span>
            <span aria-hidden="true">·</span>
            <span>{isSaved ? (isDirty ? 'Unsaved changes' : 'Saved') : 'Draft (not saved)'}</span>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSaveProject}
            className="inline-flex items-center gap-2 rounded-lg bg-violet-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-cyan-400 whitespace-nowrap"
          >
            <Save className="h-4 w-4" />
            {isSaved && !isDirty ? 'Saved' : 'Save Project'}
          </button>

          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              aria-expanded={exportOpen}
              aria-haspopup="menu"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-800/70 px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700/80 whitespace-nowrap"
            >
              <Download className="h-4 w-4 text-cyan-400" />
              Export
              <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {exportOpen && (
              <div
                role="menu"
                className="absolute right-0 z-30 mt-2 w-52 rounded-lg border border-slate-700 bg-[#131B2E] p-1.5 shadow-xl"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportPdf}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
                >
                  <FileDown className="h-4 w-4 text-cyan-400" />
                  Download PDF Brief
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleCopyBrief}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
                >
                  <Copy className="h-4 w-4 text-violet-400" />
                  Copy Formatted Brief
                </button>
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800"
                >
                  <FileJson className="h-4 w-4 text-emerald-400" />
                  Export JSON Data
                </button>
              </div>
            )}
          </div>

          {isSaved && (
            <button
              type="button"
              onClick={onDeleteProject}
              aria-label={`Delete ${project.input.projectName}`}
              className="rounded-lg border border-slate-800 bg-[#111827] p-2 text-slate-400 transition-colors hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400"
              title="Delete project"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Engine Attribution Banner */}
      <div
        className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-xs leading-relaxed ${
          project.engine === 'gemini'
            ? 'border-cyan-500/25 bg-cyan-500/5 text-slate-300'
            : 'border-amber-500/30 bg-amber-500/10 text-amber-100'
        }`}
      >
        <Info
          className={`mt-0.5 h-4 w-4 shrink-0 ${
            project.engine === 'gemini' ? 'text-cyan-400' : 'text-amber-400'
          }`}
        />
        <p>
          <strong className="font-semibold">
            {project.engine === 'gemini'
              ? 'Gemini AI Analysis:'
              : 'Rule-Based Fallback Analysis:'}
          </strong>{' '}
          {project.engineDetail}
        </p>
      </div>

      {/* Workspace Segmented Tabs */}
      <div
        role="tablist"
        aria-label="Project analysis sections"
        className="flex items-center gap-1 overflow-x-auto border-b border-slate-800/80 pb-px"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                isActive
                  ? 'border-cyan-400 text-slate-50'
                  : 'border-transparent text-slate-400 hover:border-slate-700 hover:text-slate-200'
              }`}
            >
              {tab.label}
              {typeof tab.count === 'number' && (
                <span
                  className={`font-mono text-xs tabular-nums ${
                    isActive ? 'text-cyan-300' : 'text-slate-500'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="pt-1">
        {activeTab === 'readiness' && (
          <ReadinessPanel
            readiness={readiness}
            onJumpToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'requirements' && (
          <div className="space-y-5">
            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
              <div
                role="group"
                aria-label="Filter requirements by category"
                className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-slate-800 bg-[#0E1526] p-1"
              >
                {(
                  [
                    { id: 'all', label: `All (${readiness.counts.totalRequirements})` },
                    { id: 'confirmed', label: `Confirmed (${readiness.counts.confirmed})` },
                    { id: 'unclear', label: `Unclear (${readiness.counts.unclear})` },
                    { id: 'missing', label: `Missing (${readiness.counts.missing})` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setReqFilter(item.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap tabular-nums ${
                      reqFilter === item.id
                        ? 'bg-slate-800 text-slate-50'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="relative w-full md:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <label htmlFor="req-search" className="sr-only">
                  Search requirements
                </label>
                <input
                  id="req-search"
                  type="search"
                  value={reqSearch}
                  onChange={(e) => setReqSearch(e.target.value)}
                  placeholder="Filter requirements..."
                  className="w-full rounded-lg border border-slate-800 bg-[#111827] py-2 pl-9 pr-3 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
              </div>
            </div>

            {filteredRequirements.length === 0 ? (
              <div className="rounded-xl border border-slate-800/80 bg-[#111827] px-6 py-12 text-center text-sm text-slate-400">
                No requirements match the selected category or search text.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredRequirements.map((req) => {
                  const meta =
                    req.category === 'confirmed'
                      ? {
                          label: 'Confirmed',
                          icon: CheckCircle2,
                          textClass: 'text-emerald-400',
                        }
                      : req.category === 'unclear'
                        ? {
                            label: 'Unclear',
                            icon: AlertTriangle,
                            textClass: 'text-amber-400',
                          }
                        : {
                            label: 'Missing Information',
                            icon: HelpCircle,
                            textClass: 'text-rose-400',
                          };
                  const CatIcon = meta.icon;

                  return (
                    <article
                      key={req.id}
                      className="rounded-xl border border-slate-800/80 bg-[#111827] p-5 sm:p-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-display text-base font-semibold text-slate-100">
                          {req.title}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.textClass}`}
                        >
                          <CatIcon className="h-3.5 w-3.5" />
                          {meta.label}
                        </span>
                      </div>

                      <div className="mt-4 rounded-lg border border-slate-800/70 bg-[#0B1120] p-3.5">
                        <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
                          <Quote className="h-3 w-3 text-slate-500" />
                          Supporting quote from client request
                        </p>
                        {req.sourceQuote ? (
                          <p className="mt-1.5 text-sm leading-relaxed text-slate-200">
                            &ldquo;{req.sourceQuote}&rdquo;
                          </p>
                        ) : (
                          <p className="mt-1.5 text-xs italic text-slate-500">
                            Not stated in submitted request — no quote invented.
                          </p>
                        )}
                      </div>

                      <div className="mt-4 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                        <div>
                          <p className="text-xs font-medium text-slate-400">
                            Why it belongs here
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate-300">
                            {req.rationale}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-slate-400">
                            Information needed
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-cyan-200/90">
                            {req.suggestion}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 border-t border-slate-800/70 pt-3">
                        <label
                          htmlFor={`note-${req.id}`}
                          className="block text-[11px] font-medium text-slate-500"
                        >
                          Reviewer note (optional)
                        </label>
                        <input
                          id={`note-${req.id}`}
                          type="text"
                          value={req.userNote ?? ''}
                          onChange={(e) => handleRequirementNote(req.id, e.target.value)}
                          placeholder="Add decision, stakeholder owner, or follow-up detail..."
                          className="mt-1.5 w-full rounded-md border border-slate-800 bg-[#0B1120] px-3 py-1.5 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'vague' && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="space-y-4 xl:col-span-7">
              {project.analysis.vagueTerms.length === 0 ? (
                <div className="rounded-xl border border-slate-800/80 bg-[#111827] px-6 py-12 text-center">
                  <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-400" />
                  <h3 className="mt-3 font-display text-base font-semibold text-slate-100">
                    No vague terms flagged
                  </h3>
                  <p className="mt-1 text-sm text-slate-400">
                    The submitted text did not trigger common subjective qualifiers.
                  </p>
                </div>
              ) : (
                project.analysis.vagueTerms.map((term) => (
                  <article
                    key={term.id}
                    className="rounded-xl border border-slate-800/80 bg-[#111827] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-semibold text-amber-300">
                        &ldquo;{term.term}&rdquo;
                      </h3>
                      <span className="text-xs text-slate-400">Needs quantification</span>
                    </div>

                    <p className="mt-3 rounded-lg border border-slate-800/70 bg-[#0B1120] px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
                      <HighlightedText
                        text={`"${term.sourceQuote}"`}
                        vagueTerms={[term]}
                      />
                    </p>

                    <div className="mt-4 space-y-2 text-xs leading-relaxed">
                      <p className="text-slate-300">
                        <span className="font-medium text-slate-400">Why clarify: </span>
                        {term.explanation}
                      </p>
                      <p className="text-cyan-200/90">
                        <span className="font-medium text-cyan-400">Suggested target: </span>
                        {term.suggestedReplacement}
                      </p>
                    </div>
                  </article>
                ))
              )}
            </div>

            <aside className="xl:col-span-5">
              <div className="sticky top-6 rounded-xl border border-slate-800/80 bg-[#111827] p-6">
                <h2 className="font-display text-sm font-semibold text-slate-100">
                  Highlighted Client Text
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Ambiguous terms detected directly inside the original submission.
                </p>
                <div className="mt-4 max-h-[520px] space-y-4 overflow-y-auto rounded-lg border border-slate-800/70 bg-[#0B1120] p-4 text-xs leading-relaxed text-slate-300">
                  <div>
                    <p className="mb-1.5 font-medium text-slate-400">Project description</p>
                    <HighlightedText
                      text={project.input.description}
                      vagueTerms={project.analysis.vagueTerms}
                    />
                  </div>
                  {project.input.requirements && (
                    <div className="border-t border-slate-800/80 pt-4">
                      <p className="mb-1.5 font-medium text-slate-400">
                        Requirements &amp; instructions
                      </p>
                      <HighlightedText
                        text={project.input.requirements}
                        vagueTerms={project.analysis.vagueTerms}
                      />
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        )}

        {activeTab === 'questions' && (
          <div className="space-y-6">
            {/* Add Custom Question Bar */}
            <div className="rounded-xl border border-slate-800/80 bg-[#111827] p-5">
              <h2 className="font-display text-sm font-semibold text-slate-100">
                Add a client clarification question
              </h2>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <label htmlFor="custom-question" className="sr-only">
                  Clarification question text
                </label>
                <input
                  id="custom-question"
                  type="text"
                  value={newQuestionText}
                  onChange={(e) => setNewQuestionText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddQuestion();
                    }
                  }}
                  placeholder="Ask a specific question to clarify scope, constraints, or sign-off..."
                  className="flex-1 rounded-lg border border-slate-700 bg-[#0B1120] px-3.5 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-cyan-400 focus:outline-none"
                />
                <label htmlFor="custom-priority" className="sr-only">
                  Question priority
                </label>
                <select
                  id="custom-priority"
                  value={newQuestionPriority}
                  onChange={(e) => setNewQuestionPriority(e.target.value as PriorityLevel)}
                  className="rounded-lg border border-slate-700 bg-[#0B1120] px-3 py-2 text-sm text-slate-200 focus:border-cyan-400 focus:outline-none"
                >
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
                <button
                  type="button"
                  onClick={handleAddQuestion}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-4 py-2 text-sm font-medium text-white hover:bg-violet-500 whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  Add Question
                </button>
              </div>
            </div>

            {(['high', 'medium', 'low'] as const).map((level) => {
              const items = groupedQuestions[level];
              const meta =
                level === 'high'
                  ? { label: 'High Priority', color: 'text-rose-400', desc: 'Must resolve before cost, architecture, or schedule lock.' }
                  : level === 'medium'
                    ? { label: 'Medium Priority', color: 'text-amber-400', desc: 'Important for accurate scoping and acceptance criteria.' }
                    : { label: 'Low Priority', color: 'text-cyan-400', desc: 'Helpful context for polish, training, and handover.' };

              return (
                <section key={level} className="space-y-3">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-800/80 pb-2">
                    <h3 className={`font-display text-sm font-semibold ${meta.color}`}>
                      {meta.label}
                      <span className="ml-2 font-mono text-xs text-slate-400 tabular-nums">
                        ({items.filter((q) => !q.resolved).length} open / {items.length} total)
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500">{meta.desc}</p>
                  </div>

                  {items.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-800 px-4 py-5 text-center text-xs text-slate-500">
                      No {level} priority questions.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {items.map((q) => (
                        <article
                          key={q.id}
                          className={`rounded-xl border p-4 transition-colors sm:p-5 ${
                            q.resolved
                              ? 'border-emerald-500/25 bg-[#0F172A]/80'
                              : 'border-slate-800/80 bg-[#111827]'
                          }`}
                        >
                          <div className="flex items-start gap-3.5">
                            <button
                              type="button"
                              onClick={() => handleToggleQuestion(q.id)}
                              aria-label={
                                q.resolved
                                  ? `Mark question unresolved: ${q.question}`
                                  : `Mark question resolved: ${q.question}`
                              }
                              aria-pressed={q.resolved}
                              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors focus-visible:outline-2 focus-visible:outline-cyan-400 ${
                                q.resolved
                                  ? 'border-emerald-500 bg-emerald-500 text-slate-950'
                                  : 'border-slate-600 bg-[#0B1120] hover:border-cyan-400'
                              }`}
                            >
                              {q.resolved && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                            </button>

                            <div className="min-w-0 flex-1 space-y-2">
                              <div className="flex flex-wrap items-start justify-between gap-2">
                                <p
                                  className={`text-sm font-medium leading-relaxed ${
                                    q.resolved ? 'text-slate-400 line-through' : 'text-slate-100'
                                  }`}
                                >
                                  {q.question}
                                </p>
                                <span
                                  className={`text-xs shrink-0 ${
                                    q.resolved ? 'text-emerald-400' : 'text-slate-500'
                                  }`}
                                >
                                  {q.resolved ? 'Resolved' : 'Open'}
                                </span>
                              </div>

                              <p className="text-xs leading-relaxed text-slate-400">
                                {q.context}
                              </p>

                              <div className="pt-1">
                                <label htmlFor={`answer-${q.id}`} className="sr-only">
                                  Client response for {q.question}
                                </label>
                                <input
                                  id={`answer-${q.id}`}
                                  type="text"
                                  value={q.answer ?? ''}
                                  onChange={(e) => handleQuestionAnswer(q.id, e.target.value)}
                                  placeholder="Record client answer or agreed decision..."
                                  className="w-full rounded-md border border-slate-800 bg-[#0B1120] px-3 py-1.5 text-xs text-slate-200 placeholder-slate-600 focus:border-cyan-400 focus:outline-none"
                                />
                              </div>
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {activeTab === 'brief' && (
          <StructuredBriefEditor
            brief={project.analysis.structuredBrief}
            isCompleted={project.isCompleted}
            onChange={handleBriefChange}
            onToggleCompleted={handleToggleCompleted}
          />
        )}

        {activeTab === 'source' && (
          <div className="mx-auto max-w-4xl space-y-6 rounded-xl border border-slate-800/80 bg-[#111827] p-6 sm:p-8">
            <div className="border-b border-slate-800/80 pb-4">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Original Client Submission
              </h2>
              <p className="mt-1 text-xs text-slate-400">
                Preserved verbatim for auditability. Highlighted phrases were flagged as vague language.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-slate-500">Project name</p>
                <p className="mt-1 font-medium text-slate-100">{project.input.projectName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Client / business</p>
                <p className="mt-1 font-medium text-slate-100">
                  {project.input.clientName.trim() || 'Not provided'}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">Project description</p>
              <div className="mt-2 rounded-lg border border-slate-800/80 bg-[#0B1120] p-4 text-sm leading-relaxed text-slate-200">
                <HighlightedText
                  text={project.input.description}
                  vagueTerms={project.analysis.vagueTerms}
                />
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-slate-400">Requirements &amp; instructions</p>
              <div className="mt-2 rounded-lg border border-slate-800/80 bg-[#0B1120] p-4 text-sm leading-relaxed text-slate-200">
                {project.input.requirements ? (
                  <HighlightedText
                    text={project.input.requirements}
                    vagueTerms={project.analysis.vagueTerms}
                  />
                ) : (
                  <span className="italic text-slate-500">No additional requirements provided.</span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
