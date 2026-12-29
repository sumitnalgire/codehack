import { CheckCircle2, AlertTriangle, HelpCircle, Info } from 'lucide-react';
import type { ReadinessBreakdown } from '../lib/types';

interface ReadinessPanelProps {
  readiness: ReadinessBreakdown;
  onJumpToTab?: (tab: 'requirements' | 'vague' | 'questions' | 'brief') => void;
}

export function ReadinessPanel({ readiness, onJumpToTab }: ReadinessPanelProps) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, readiness.overallScore));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const statusTone =
    clamped >= 80
      ? { stroke: '#34D399', text: 'text-emerald-400', label: 'Ready for Kickoff' }
      : clamped >= 60
        ? { stroke: '#22D3EE', text: 'text-cyan-400', label: 'Needs Minor Clarification' }
        : clamped >= 40
          ? { stroke: '#FBBF24', text: 'text-amber-400', label: 'Clarification Required' }
          : { stroke: '#FB7185', text: 'text-rose-400', label: 'Incomplete Brief' };

  const metrics = [
    {
      label: 'Requirement Clarity',
      weight: '40% weight',
      score: readiness.requirementClarityScore,
      detail: `${readiness.counts.confirmed} confirmed of ${readiness.counts.totalRequirements} total items`,
      barColor: 'bg-cyan-400',
    },
    {
      label: 'Missing Info Coverage',
      weight: '30% weight',
      score: readiness.missingCoverageScore,
      detail:
        readiness.counts.missing === 0
          ? 'No baseline gaps detected'
          : `${readiness.counts.missing} missing area${readiness.counts.missing === 1 ? '' : 's'} flagged (-15 pts each)`,
      barColor: 'bg-violet-400',
    },
    {
      label: 'Question Resolution',
      weight: '30% weight',
      score: readiness.questionResolutionScore,
      detail: `${readiness.counts.resolvedQuestions} of ${readiness.counts.totalQuestions} questions resolved`,
      barColor: 'bg-emerald-400',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Radial Overall Readiness Card */}
        <div className="flex flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-[#111827] p-6 text-center lg:col-span-4">
          <div className="relative h-36 w-36">
            <svg viewBox="0 0 132 132" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle
                cx="66"
                cy="66"
                r={radius}
                stroke="#1E293B"
                strokeWidth="11"
                fill="none"
              />
              <circle
                cx="66"
                cy="66"
                r={radius}
                stroke={statusTone.stroke}
                strokeWidth="11"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{ transition: 'stroke-dashoffset 0.35s cubic-bezier(0.16,1,0.3,1)' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-3xl font-semibold text-slate-50 tabular-nums">
                {clamped}%
              </span>
              <span className="mt-0.5 text-[11px] text-slate-400">Readiness</span>
            </div>
          </div>

          <h3 className={`mt-4 font-display text-lg font-semibold ${statusTone.text}`}>
            {readiness.status}
          </h3>
          <p className="mt-1.5 max-w-[260px] text-xs leading-relaxed text-slate-400">
            Internal weighted indicator calculated directly from your categorized requirements and resolved questions.
          </p>
        </div>

        {/* Factor Breakdown */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-800/80 bg-[#111827] p-6 lg:col-span-8">
          <div>
            <h3 className="font-display text-base font-semibold text-slate-100">
              Readiness Score Breakdown
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Every factor updates live as you resolve clarification questions.
            </p>

            <div className="mt-5 space-y-5">
              {metrics.map((m) => (
                <div key={m.label}>
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <div className="flex items-baseline gap-2">
                      <span className="font-medium text-slate-100">{m.label}</span>
                      <span className="text-xs text-slate-500">· {m.weight}</span>
                    </div>
                    <span className="font-mono text-sm font-medium text-slate-100 tabular-nums">
                      {m.score}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full ${m.barColor} transition-all duration-300`}
                      style={{ width: `${m.score}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">{m.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-start gap-2.5 border-t border-slate-800/80 pt-4 text-xs leading-relaxed text-slate-400">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
            <div>
              <p className="text-slate-300">How this score is calculated</p>
              <p className="mt-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                {readiness.explanation}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Disclaimer: This indicator is a project-scoping heuristic built for BriefReady and is not a verified industry standard.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Action Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onJumpToTab?.('requirements')}
          className="rounded-xl border border-slate-800/80 bg-[#111827] p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#161F33] focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Confirmed items</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {readiness.counts.confirmed}
          </p>
          <p className="mt-1 text-xs text-slate-500">Clearly stated in request</p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('requirements')}
          className="rounded-xl border border-slate-800/80 bg-[#111827] p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#161F33] focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Unclear & missing</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {readiness.counts.unclear + readiness.counts.missing}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {readiness.counts.unclear} unclear · {readiness.counts.missing} missing
          </p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('vague')}
          className="rounded-xl border border-slate-800/80 bg-[#111827] p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#161F33] focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Vague expressions</span>
            <AlertTriangle className="h-4 w-4 text-violet-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {readiness.counts.vagueTerms}
          </p>
          <p className="mt-1 text-xs text-slate-500">Needs measurable targets</p>
        </button>

        <button
          type="button"
          onClick={() => onJumpToTab?.('questions')}
          className="rounded-xl border border-slate-800/80 bg-[#111827] p-5 text-left transition-colors hover:border-slate-700 hover:bg-[#161F33] focus-visible:outline-2 focus-visible:outline-cyan-400"
        >
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Unresolved questions</span>
            <HelpCircle className="h-4 w-4 text-rose-400" />
          </div>
          <p className="mt-3 font-mono text-2xl font-semibold text-slate-50 tabular-nums">
            {readiness.counts.unresolvedQuestions}
          </p>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            {readiness.counts.highPriorityUnresolved} high priority open
          </p>
        </button>
      </div>
    </div>
  );
}
