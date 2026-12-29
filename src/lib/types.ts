export type RequirementCategory = 'confirmed' | 'unclear' | 'missing';

export type PriorityLevel = 'high' | 'medium' | 'low';

export type AnalysisEngine = 'gemini' | 'rule-based-fallback';

export type ReadinessStatus =
  | 'Ready for Kickoff'
  | 'Needs Minor Clarification'
  | 'Clarification Required'
  | 'Incomplete Brief';

export interface RequirementItem {
  id: string;
  category: RequirementCategory;
  title: string;
  /** Exact substring from client text for confirmed/unclear, or null for missing items. */
  sourceQuote: string | null;
  /** Explanation of why this requirement belongs in its category. */
  rationale: string;
  /** Actionable detail requested to make this requirement unambiguous or complete. */
  suggestion: string;
  /** Optional user-entered note or follow-up decision. */
  userNote?: string;
}

export interface VagueTermItem {
  id: string;
  term: string;
  /** Exact snippet from client text where the vague expression appears. */
  sourceQuote: string;
  /** Explanation of why this phrasing introduces project risk or ambiguity. */
  explanation: string;
  /** Concrete measurable criteria suggestion. */
  suggestedReplacement: string;
}

export interface ClarificationQuestion {
  id: string;
  priority: PriorityLevel;
  question: string;
  context: string;
  relatedRequirementTitle?: string;
  resolved: boolean;
  answer?: string;
}

export interface StructuredBrief {
  projectOverview: string;
  problemStatement: string;
  objectives: string[];
  confirmedRequirements: string[];
  unclearRequirements: string[];
  missingInformation: string[];
  functionalRequirements: string[];
  suggestedDeliverables: string[];
  clarificationQuestions: string[];
  assumptions: string[];
}

export interface AnalysisResult {
  requirements: RequirementItem[];
  vagueTerms: VagueTermItem[];
  clarificationQuestions: ClarificationQuestion[];
  structuredBrief: StructuredBrief;
}

export interface ProjectInput {
  projectName: string;
  clientName: string;
  description: string;
  requirements: string;
}

export interface ReadinessBreakdown {
  overallScore: number;
  status: ReadinessStatus;
  requirementClarityScore: number;
  requirementClarityWeight: number;
  missingCoverageScore: number;
  missingCoverageWeight: number;
  questionResolutionScore: number;
  questionResolutionWeight: number;
  counts: {
    confirmed: number;
    unclear: number;
    missing: number;
    totalRequirements: number;
    vagueTerms: number;
    totalQuestions: number;
    resolvedQuestions: number;
    unresolvedQuestions: number;
    highPriorityUnresolved: number;
  };
  explanation: string;
}

export interface ProjectRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  input: ProjectInput;
  engine: AnalysisEngine;
  engineDetail: string;
  analysis: AnalysisResult;
  /** True when the user marks the brief reviewed/finalized or saves manual edits. */
  isCompleted: boolean;
}

export interface AnalyzeApiResponse {
  engine: AnalysisEngine;
  engineDetail: string;
  analysis: AnalysisResult;
  quotesVerified: boolean;
  removedUnverifiedQuotes: number;
}
