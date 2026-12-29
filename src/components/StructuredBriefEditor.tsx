import { Plus, Trash2, CheckSquare, Square } from 'lucide-react';
import type { StructuredBrief } from '../lib/types';

interface StructuredBriefEditorProps {
  brief: StructuredBrief;
  isCompleted: boolean;
  onChange: (nextBrief: StructuredBrief) => void;
  onToggleCompleted: () => void;
}

type ListKey =
  | 'objectives'
  | 'confirmedRequirements'
  | 'unclearRequirements'
  | 'missingInformation'
  | 'functionalRequirements'
  | 'suggestedDeliverables'
  | 'clarificationQuestions'
  | 'assumptions';

const LIST_SECTIONS: Array<{ key: ListKey; number: string; title: string; hint: string }> = [
  {
    key: 'objectives',
    number: '03',
    title: 'Objectives',
    hint: 'Clear business outcomes this project should deliver.',
  },
  {
    key: 'confirmedRequirements',
    number: '04',
    title: 'Confirmed Requirements',
    hint: 'Concrete requirements explicitly supported by client input.',
  },
  {
    key: 'unclearRequirements',
    number: '05',
    title: 'Unclear Requirements',
    hint: 'Statements needing quantification, examples, or tighter scope.',
  },
  {
    key: 'missingInformation',
    number: '06',
    title: 'Missing Information',
    hint: 'Gaps not addressed in the original request.',
  },
  {
    key: 'functionalRequirements',
    number: '07',
    title: 'Functional Requirements',
    hint: 'Specific behaviors, features, and workflows the system must support.',
  },
  {
    key: 'suggestedDeliverables',
    number: '08',
    title: 'Suggested Deliverables',
    hint: 'Tangible outputs expected across discovery, build, and launch.',
  },
  {
    key: 'clarificationQuestions',
    number: '09',
    title: 'Clarification Questions',
    hint: 'Questions to send to the client before locking final scope.',
  },
  {
    key: 'assumptions',
    number: '10',
    title: 'Assumptions',
    hint: 'Working boundaries that protect both client and delivery team.',
  },
];

export function StructuredBriefEditor({
  brief,
  isCompleted,
  onChange,
  onToggleCompleted,
}: StructuredBriefEditorProps) {
  const updateListItem = (key: ListKey, idx: number, value: string) => {
    const next = brief[key].map((item, i) => (i === idx ? value : item));
    onChange({ ...brief, [key]: next });
  };

  const removeListItem = (key: ListKey, idx: number) => {
    const next = brief[key].filter((_, i) => i !== idx);
    onChange({ ...brief, [key]: next });
  };

  const addListItem = (key: ListKey) => {
    onChange({ ...brief, [key]: [...brief[key], ''] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800/80 bg-[#111827] px-6 py-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-100">
            Editable Project Brief
          </h2>
          <p className="mt-0.5 text-xs text-slate-400">
            Every section below is directly editable and included in PDF, Clipboard, and JSON exports.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleCompleted}
          className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            isCompleted
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/20'
              : 'border-slate-700 bg-slate-800/60 text-slate-200 hover:bg-slate-800'
          }`}
        >
          {isCompleted ? (
            <CheckSquare className="h-4 w-4 text-emerald-400" />
          ) : (
            <Square className="h-4 w-4 text-slate-400" />
          )}
          {isCompleted ? 'Completed Brief' : 'Mark Brief Complete'}
        </button>
      </div>

      {/* Prose sections 01 & 02 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-800/80 bg-[#111827] p-6">
          <label htmlFor="brief-overview" className="block font-display text-sm font-semibold text-slate-100">
            01. Project Overview
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Executive summary of the requested initiative.
          </p>
          <textarea
            id="brief-overview"
            rows={5}
            value={brief.projectOverview}
            onChange={(e) => onChange({ ...brief, projectOverview: e.target.value })}
            className="mt-3 w-full rounded-lg border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
        </section>

        <section className="rounded-xl border border-slate-800/80 bg-[#111827] p-6">
          <label htmlFor="brief-problem" className="block font-display text-sm font-semibold text-slate-100">
            02. Problem Statement
          </label>
          <p className="mt-1 text-xs text-slate-500">
            Core operational pain point driving the project.
          </p>
          <textarea
            id="brief-problem"
            rows={5}
            value={brief.problemStatement}
            onChange={(e) => onChange({ ...brief, problemStatement: e.target.value })}
            className="mt-3 w-full rounded-lg border border-slate-800 bg-[#0B1120] px-3.5 py-2.5 text-sm leading-relaxed text-slate-100 focus:border-cyan-400 focus:outline-none"
          />
        </section>
      </div>

      {/* Editable list sections 03 - 10 */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {LIST_SECTIONS.map((section) => {
          const items = brief[section.key];
          return (
            <section
              key={section.key}
              className="flex flex-col rounded-xl border border-slate-800/80 bg-[#111827] p-6"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-100">
                    {section.number}. {section.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500">{section.hint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addListItem(section.key)}
                  aria-label={`Add item to ${section.title}`}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/60 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3 w-3" />
                  Add
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                {items.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-800 px-3 py-4 text-center text-xs text-slate-500">
                    No items listed. Click Add to include one.
                  </p>
                ) : (
                  items.map((item, idx) => (
                    <div key={`${section.key}-${idx}`} className="flex items-start gap-2">
                      <label htmlFor={`${section.key}-${idx}`} className="sr-only">
                        {section.title} item {idx + 1}
                      </label>
                      <textarea
                        id={`${section.key}-${idx}`}
                        rows={item.length > 90 ? 3 : 2}
                        value={item}
                        onChange={(e) => updateListItem(section.key, idx, e.target.value)}
                        placeholder={`Enter ${section.title.toLowerCase()} item...`}
                        className="w-full rounded-lg border border-slate-800 bg-[#0B1120] px-3 py-2 text-xs leading-relaxed text-slate-200 focus:border-cyan-400 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => removeListItem(section.key, idx)}
                        aria-label={`Remove item ${idx + 1} from ${section.title}`}
                        className="mt-1 rounded-md p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
