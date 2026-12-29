import type { AnalysisResult, ReadinessBreakdown, ReadinessStatus } from './types';

export const READINESS_WEIGHTS = {
  clarity: 0.4,
  missingCoverage: 0.3,
  questionResolution: 0.3,
} as const;

export function getReadinessStatus(score: number): ReadinessStatus {
  if (score >= 80) return 'Ready for Kickoff';
  if (score >= 60) return 'Needs Minor Clarification';
  if (score >= 40) return 'Clarification Required';
  return 'Incomplete Brief';
}

export function calculateReadiness(analysis: AnalysisResult): ReadinessBreakdown {
  const confirmed = analysis.requirements.filter((r) => r.category === 'confirmed').length;
  const unclear = analysis.requirements.filter((r) => r.category === 'unclear').length;
  const missing = analysis.requirements.filter((r) => r.category === 'missing').length;
  const totalRequirements = confirmed + unclear + missing;

  const totalQuestions = analysis.clarificationQuestions.length;
  const resolvedQuestions = analysis.clarificationQuestions.filter((q) => q.resolved).length;
  const unresolvedQuestions = totalQuestions - resolvedQuestions;
  const highPriorityUnresolved = analysis.clarificationQuestions.filter(
    (q) => q.priority === 'high' && !q.resolved
  ).length;

  // 1. Requirement Clarity (40%): proportion of identified requirements that are confirmed.
  const requirementClarityScore =
    totalRequirements === 0 ? 0 : Math.round((confirmed / totalRequirements) * 100);

  // 2. Missing Information Coverage (30%): starts at 100, deducts 15 points per missing gap (floor 0).
  // If there are no requirements extracted at all, coverage defaults to 0.
  const missingCoverageScore =
    totalRequirements === 0 ? 0 : Math.max(0, Math.round(100 - missing * 15));

  // 3. Question Resolution (30%): percentage of generated clarification questions resolved.
  // If zero questions were generated, resolves cleanly to 100% only when requirements exist.
  const questionResolutionScore =
    totalQuestions === 0
      ? totalRequirements > 0
        ? 100
        : 0
      : Math.round((resolvedQuestions / totalQuestions) * 100);

  const overallScore = Math.round(
    requirementClarityScore * READINESS_WEIGHTS.clarity +
      missingCoverageScore * READINESS_WEIGHTS.missingCoverage +
      questionResolutionScore * READINESS_WEIGHTS.questionResolution
  );

  const status = getReadinessStatus(overallScore);

  const explanation =
    `Weighted heuristic score: (${requirementClarityScore}% clarity × 40%) + ` +
    `(${missingCoverageScore}% missing-info coverage × 30%) + ` +
    `(${questionResolutionScore}% question resolution × 30%) = ${overallScore}%. ` +
    `Missing-info coverage deducts 15 points per identified gap from 100.`;

  return {
    overallScore,
    status,
    requirementClarityScore,
    requirementClarityWeight: READINESS_WEIGHTS.clarity,
    missingCoverageScore,
    missingCoverageWeight: READINESS_WEIGHTS.missingCoverage,
    questionResolutionScore,
    questionResolutionWeight: READINESS_WEIGHTS.questionResolution,
    counts: {
      confirmed,
      unclear,
      missing,
      totalRequirements,
      vagueTerms: analysis.vagueTerms.length,
      totalQuestions,
      resolvedQuestions,
      unresolvedQuestions,
      highPriorityUnresolved,
    },
    explanation,
  };
}
