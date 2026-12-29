import { useState, type FormEvent } from 'react';
import { Loader2, ArrowRight, FileText, RotateCcw, AlertCircle } from 'lucide-react';
import { SAMPLE_REQUESTS } from '../lib/sampleProjects';
import type { ProjectInput } from '../lib/types';

interface AnalyzerInputViewProps {
  initialInput?: ProjectInput;
  geminiConfigured: boolean | null;
  isAnalyzing: boolean;
  errorMessage: string | null;
  onSubmit: (input: ProjectInput) => void;
  onCancel?: () => void;
}

const EMPTY_INPUT: ProjectInput = {
  projectName: '',
  clientName: '',
  description: '',
  requirements: '',
};

export function AnalyzerInputView({
  initialInput,
  geminiConfigured,
  isAnalyzing,
  errorMessage,
  onSubmit,
  onCancel,
}: AnalyzerInputViewProps) {
  const [form, setForm] = useState<ProjectInput>(initialInput ?? EMPTY_INPUT);
  const [validationErrors, setValidationErrors] = useState<{
    projectName?: string;
    description?: string;
  }>({});

  const loadSample = (sampleIndex: number) => {
    const template = SAMPLE_REQUESTS[sampleIndex];
    if (!template) return;
    setForm({ ...template.input });
    setValidationErrors({});
  };

  const handleReset = () => {
    setForm(EMPTY_INPUT);
    setValidationErrors({});
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { projectName?: string; description?: string } = {};

    if (!form.projectName.trim()) {
      nextErrors.projectName = 'Please enter a project name.';
    }
    if (form.description.trim().length < 15 && form.requirements.trim().length < 15) {
      nextErrors.description =
        'Provide at least 15 characters in the project description or requirements so the analyzer has enough context.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setValidationErrors(nextErrors);
      return;
    }

    setValidationErrors({});
    onSubmit({
      projectName: form.projectName.trim(),
      clientName: form.clientName.trim(),
      description: form.description.trim(),
      requirements: form.requirements.trim(),
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 animate-view-enter">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-800/80 pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-cyan-400">New Project Analysis</p>
          <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-50 sm:text-3xl">
            Submit a client request
          </h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Paste emails, meeting notes, or rough scope requests to extract confirmed facts, vague language, missing gaps, and clarification questions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadSample(0)}
          disabled={isAnalyzing}
          className="inline-flex items-center gap-2 rounded-lg border border-violet-500/40 bg-violet-500/10 px-4 py-2 text-sm font-medium text-violet-200 transition-colors hover:bg-violet-500/20 disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <FileText className="h-4 w-4 text-violet-300" />
          Load Sample Request
        </button>
      </div>

      {/* Quick Sample Scenario Switcher */}
      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
        <span className="mr-1 text-slate-400">Sample scenarios:</span>
        {SAMPLE_REQUESTS.map((sample, idx) => (
          <button
            key={sample.id}
            type="button"
            disabled={isAnalyzing}
            onClick={() => loadSample(idx)}
            className="rounded-md border border-slate-800/90 bg-[#111827] px-3 py-1.5 text-slate-300 transition-colors hover:border-slate-600 hover:bg-[#161F33] hover:text-slate-100 disabled:opacity-50 whitespace-nowrap"
          >
            {sample.label}
          </button>
        ))}
      </div>

      {/* Analysis Engine Transparency Note */}
      {geminiConfigured === false && (
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs leading-relaxed text-amber-200">
          Gemini API credentials are not configured in this environment. Running an analysis will use the clearly labeled rule-based fallback analyzer so every workflow remains testable.
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{errorMessage}</p>
        </div>
      )}

      {/* Requirement Input Form */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-6 rounded-xl border border-slate-800/80 bg-[#111827] p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="project-name"
              className="block text-sm font-medium text-slate-200"
            >
              Project name <span className="text-rose-400">*</span>
            </label>
            <input
              id="project-name"
              type="text"
              value={form.projectName}
              onChange={(e) => {
                setForm((prev) => ({ ...prev, projectName: e.target.value }));
                if (validationErrors.projectName) {
                  setValidationErrors((prev) => ({ ...prev, projectName: undefined }));
                }
              }}
              placeholder="e.g., Warehouse Inventory Dashboard Modernization"
              disabled={isAnalyzing}
              aria-invalid={Boolean(validationErrors.projectName)}
              aria-describedby={validationErrors.projectName ? 'project-name-err' : undefined}
              className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
            {validationErrors.projectName && (
              <p id="project-name-err" className="mt-1.5 text-xs text-rose-400">
                {validationErrors.projectName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="client-name"
              className="block text-sm font-medium text-slate-200"
            >
              Client or business name{' '}
              <span className="text-xs font-normal text-slate-500">(optional)</span>
            </label>
            <input
              id="client-name"
              type="text"
              value={form.clientName}
              onChange={(e) => setForm((prev) => ({ ...prev, clientName: e.target.value }))}
              placeholder="e.g., Apex Industrial Logistics"
              disabled={isAnalyzing}
              className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="project-description"
            className="block text-sm font-medium text-slate-200"
          >
            Project description <span className="text-rose-400">*</span>
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Include the client&apos;s raw problem statement, goals, or message exactly as received.
          </p>
          <textarea
            id="project-description"
            rows={5}
            value={form.description}
            onChange={(e) => {
              setForm((prev) => ({ ...prev, description: e.target.value }));
              if (validationErrors.description) {
                setValidationErrors((prev) => ({ ...prev, description: undefined }));
              }
            }}
            placeholder="Describe what the business wants to build, who will use it, and what issues they are trying to solve..."
            disabled={isAnalyzing}
            aria-invalid={Boolean(validationErrors.description)}
            aria-describedby={validationErrors.description ? 'description-err' : undefined}
            className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none disabled:opacity-60"
          />
          {validationErrors.description && (
            <p id="description-err" className="mt-1.5 text-xs text-rose-400">
              {validationErrors.description}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="project-requirements"
            className="block text-sm font-medium text-slate-200"
          >
            Requirements &amp; instructions{' '}
            <span className="text-xs font-normal text-slate-500">(optional)</span>
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Paste bullet points, constraints, timelines, budget notes, or integration requests.
          </p>
          <textarea
            id="project-requirements"
            rows={6}
            value={form.requirements}
            onChange={(e) => setForm((prev) => ({ ...prev, requirements: e.target.value }))}
            placeholder="- Export weekly reports as PDF&#10;- Role-based access for admins and floor supervisors&#10;- Target launch date, budget, or ERP integration notes..."
            disabled={isAnalyzing}
            className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#0B1120] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 placeholder-slate-500 transition-colors focus:border-cyan-400 focus:outline-none disabled:opacity-60"
          />
        </div>

        <div className="flex flex-col-reverse items-stretch justify-between gap-3 border-t border-slate-800/80 pt-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleReset}
              disabled={isAnalyzing}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-700 bg-transparent px-4 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100 disabled:opacity-50 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Clear Form
            </button>
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={isAnalyzing}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-400 hover:text-slate-100 disabled:opacity-50 whitespace-nowrap"
              >
                Cancel
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={isAnalyzing}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-cyan-400 disabled:opacity-60 whitespace-nowrap"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Requirements...
              </>
            ) : (
              <>
                Analyze Requirements
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
