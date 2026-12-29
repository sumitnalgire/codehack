import type {
  AnalysisResult,
  ClarificationQuestion,
  ProjectInput,
  RequirementItem,
  StructuredBrief,
  VagueTermItem,
} from './types.ts';

interface VaguePattern {
  label: string;
  regex: RegExp;
  explanation: string;
  suggestedReplacement: string;
}

const VAGUE_PATTERNS: VaguePattern[] = [
  {
    label: 'user-friendly',
    regex: /\buser[- ]friendly\b/i,
    explanation:
      'Subjective usability label with no measurable criteria for onboarding, task completion, or accessibility.',
    suggestedReplacement:
      'Define target task completion time, WCAG accessibility level (e.g., AA), supported devices, or usability test benchmarks.',
  },
  {
    label: 'easy to use',
    regex: /\beasy to use\b/i,
    explanation:
      'Means different things to technical staff, executives, and frontline operators, leading to conflicting UI revisions.',
    suggestedReplacement:
      'Specify target user skill level, maximum clicks per core workflow, and required training or onboarding duration.',
  },
  {
    label: 'fast',
    regex: /\bfast(er)?\b/i,
    explanation:
      'Unquantified speed target; teams cannot engineer or verify performance without latency, throughput, or load limits.',
    suggestedReplacement:
      'Specify concrete SLAs such as page load under 2 seconds, API response p95 under 300 ms, or concurrent user count.',
  },
  {
    label: 'high performance',
    regex: /\bhigh[- ]performance\b/i,
    explanation:
      'Broad engineering descriptor that obscures whether the priority is low latency, batch throughput, concurrency, or uptime.',
    suggestedReplacement:
      'Define peak requests per second, maximum record volume, uptime percentage (e.g., 99.9%), and timeout thresholds.',
  },
  {
    label: 'modern',
    regex: /\bmodern\b/i,
    explanation:
      'Aesthetic term that invites subjective design debates without referencing brand guidelines or functional standards.',
    suggestedReplacement:
      'Reference an approved design system, color/typography guide, responsive breakpoints, or two comparable example products.',
  },
  {
    label: 'secure',
    regex: /\bsecure(ly)?\b/i,
    explanation:
      'Security encompasses authentication, encryption, permissions, audit logs, and compliance—leaving it vague creates severe risk.',
    suggestedReplacement:
      'Specify authentication method (SSO/MFA), role-based permissions, encryption requirements, and relevant standards (e.g., ISO 27001, SOC 2, GDPR).',
  },
  {
    label: 'affordable',
    regex: /\baffordable\b/i,
    explanation:
      'Relative cost term that gives no guidance for scoping architecture, licensing, build effort, or ongoing operating cost.',
    suggestedReplacement:
      'State an approved build budget range and expected monthly operating/maintenance ceiling.',
  },
  {
    label: 'scalable',
    regex: /\bscalab(le|ility)\b/i,
    explanation:
      'Without projected growth numbers, teams risk either costly over-engineering or architecture bottlenecks.',
    suggestedReplacement:
      'Estimate initial vs. 24-month targets for users, sites, data records, and peak transaction volume.',
  },
  {
    label: 'intuitive',
    regex: /\bintuitive\b/i,
    explanation:
      'Relies on personal intuition rather than documented user journeys or acceptance criteria.',
    suggestedReplacement:
      'Document step-by-step workflows for top tasks and confirm with prototype sign-off from end users.',
  },
  {
    label: 'seamless',
    regex: /\bseamless(ly)?\b/i,
    explanation:
      'Hides real integration complexity such as sync frequency, error recovery, rate limits, and data mapping.',
    suggestedReplacement:
      'Clarify whether sync is real-time or scheduled, which system is the source of truth, and how failed syncs should behave.',
  },
  {
    label: 'asap',
    regex: /\b(asap|as soon as possible|soon|quickly)\b/i,
    explanation:
      'Creates misaligned delivery expectations across sponsors, vendors, and engineering teams.',
    suggestedReplacement:
      'Provide a firm target launch date, milestone dates, or any business deadline driving urgency.',
  },
  {
    label: 'robust',
    regex: /\brobust\b/i,
    explanation:
      'Ambiguous reliability term that does not define failure handling, backups, or recovery targets.',
    suggestedReplacement:
      'State acceptable downtime (RTO), backup frequency (RPO), retry behavior, and monitoring requirements.',
  },
  {
    label: 'simple',
    regex: /\bsimple\b/i,
    explanation:
      'Often used to downplay hidden business rules, approvals, exceptions, or reporting requirements.',
    suggestedReplacement:
      'List exact required screens, user actions, and out-of-scope features for the initial release.',
  },
  {
    label: 'flexible',
    regex: /\bflexible\b/i,
    explanation:
      'Suggests future configurability without clarifying what must be self-service vs. code-configured.',
    suggestedReplacement:
      'Specify which fields, workflows, rules, or templates business admins must edit without engineering support.',
  },
  {
    label: 'real-time',
    regex: /\breal[- ]time\b/i,
    explanation:
      'Can mean sub-second streaming, 5-second polling, or 1-minute refresh—each with major cost differences.',
    suggestedReplacement:
      'Define the exact maximum acceptable data freshness delay (e.g., under 2 seconds vs. every 60 seconds).',
  },
  {
    label: 'low cost',
    regex: /\b(low[- ]cost|cheap|cost[- ]effective)\b/i,
    explanation:
      'Does not clarify whether savings apply to initial build, hosting, licensing, or long-term support.',
    suggestedReplacement:
      'Define target budget cap and clarify total cost of ownership priorities.',
  },
  {
    label: 'mobile-friendly',
    regex: /\bmobile[- ]friendly\b/i,
    explanation:
      'Does not distinguish between a responsive web app, PWA, or native iOS/Android application with offline mode.',
    suggestedReplacement:
      'Specify required device types, OS versions, offline support needs, and camera/barcode/GPS requirements.',
  },
];

interface MissingAreaCheck {
  title: string;
  keywords: RegExp;
  rationale: string;
  suggestion: string;
  priority: 'high' | 'medium' | 'low';
  questionTemplate: (projectName: string) => string;
}

const MISSING_AREA_CHECKS: MissingAreaCheck[] = [
  {
    title: 'Project Timeline & Target Launch Date',
    keywords: /\b(deadline|launch|timeline|quarter|q[1-4]|month[s]?|week[s]?|target date|by\s+\w+\s+\d{4}|202[5-9]|2030|milestone|go[- ]live)\b/i,
    rationale: 'No concrete schedule, milestone, or launch deadline is specified in the client request.',
    suggestion: 'Provide target kickoff date, MVP milestone date, and final go-live deadline.',
    priority: 'high',
    questionTemplate: (name) =>
      `What is the target go-live date and key interim milestone schedule for ${name}?`,
  },
  {
    title: 'Budget & Cost Constraints',
    keywords: /\b(budget|\$|usd|eur|inr|£|funding|cost range|capped at|spend|quote|price|thousand|million|\d+k)\b/i,
    rationale: 'No approved budget range or financial ceiling is stated for delivery or ongoing operations.',
    suggestion: 'Share the estimated build budget range and expected recurring operating budget.',
    priority: 'high',
    questionTemplate: (name) =>
      `What is the approved budget range (initial build and ongoing maintenance) for ${name}?`,
  },
  {
    title: 'Target Users & Role Permissions',
    keywords: /\b(user role|roles|admin|manager|operator|supervisor|technician|customer|employee|staff|department|team[s]?|permission|rbac|access level)\b/i,
    rationale: 'The request does not clearly define every user role and what actions each role may perform.',
    suggestion: 'List each user persona, estimated user count, and read/write/approval permissions.',
    priority: 'high',
    questionTemplate: () =>
      'Which specific user roles will interact with the system, and what permissions does each role require?',
  },
  {
    title: 'System Integrations & Data Sources',
    keywords: /\b(erp|crm|api|sap|oracle|csv|excel|webhook|sso|database|sync|import|export|legacy|integrat|inventory system|accounting|email|sms|slack|teams)\b/i,
    rationale: 'External systems, legacy data migration needs, and integration interfaces are not specified.',
    suggestion: 'Confirm all systems to integrate with, available APIs, and historical data migration volume.',
    priority: 'high',
    questionTemplate: () =>
      'Which existing business systems, APIs, or spreadsheets must this solution integrate with or migrate data from?',
  },
  {
    title: 'Success Metrics & Measurable KPIs',
    keywords: /\b(kpi|metric|measure|success criteria|reduce\s+\w+\s+by|increase\s+\w+\s+by|roi|\d+%|sla|benchmark|target)\b/i,
    rationale: 'No quantifiable business KPIs are provided to verify whether the delivered project succeeds.',
    suggestion: 'Define 2–4 measurable targets such as time saved, error reduction, or adoption rate.',
    priority: 'medium',
    questionTemplate: (name) =>
      `Which measurable KPIs or business outcomes will determine whether ${name} is successful 90 days after launch?`,
  },
  {
    title: 'Security, Audit & Compliance Standards',
    keywords: /\b(gdpr|iso|soc\s*2|hipaa|audit log|encryption|mfa|2fa|sso|oauth|compliance|data retention|backup|privacy)\b/i,
    rationale: 'Compliance obligations, audit trail requirements, and data retention rules are missing.',
    suggestion: 'Specify regulatory standards, authentication policy, data retention duration, and audit logging needs.',
    priority: 'high',
    questionTemplate: () =>
      'Are there mandatory compliance frameworks, authentication rules (SSO/MFA), or audit trail requirements?',
  },
  {
    title: 'Acceptance Criteria & Sign-off Process',
    keywords: /\b(acceptance criteria|sign[- ]off|uat|user acceptance|approv|stakeholder|owner|sponsor|review process)\b/i,
    rationale: 'The request does not state how deliverables will be verified or who holds final sign-off authority.',
    suggestion: 'Identify project sponsor, UAT reviewers, and concrete acceptance criteria for completion.',
    priority: 'medium',
    questionTemplate: () =>
      'Who is the final decision-maker for scope sign-off, and what acceptance tests must pass before launch?',
  },
  {
    title: 'Post-Launch Support & Training',
    keywords: /\b(training|documentation|support|maintenance|handover|sla|warranty|onboarding)\b/i,
    rationale: 'No expectations are given for user training, technical handover, or post-launch support.',
    suggestion: 'Clarify training format, documentation deliverables, and desired support window after go-live.',
    priority: 'low',
    questionTemplate: () =>
      'What level of user training, documentation, and post-launch support is expected after deployment?',
  },
];

const CONCRETE_SIGNAL_REGEX =
  /\b(\d+|daily|weekly|monthly|pdf|csv|excel|json|email|sms|barcode|qr|dashboard|portal|report|export|import|login|role|admin|manager|approval|workflow|notification|alert|mobile|desktop|tablet|browser|api|erp|crm|database|sync|filter|search|upload|download|audit|log|chart|table|calendar|schedule|invoice|inventory|order|ticket|supplier|warehouse|shift|location|plant|sensor)\b/i;

export function combineInputText(input: ProjectInput): string {
  return [input.description.trim(), input.requirements.trim()].filter(Boolean).join('\n\n');
}

function splitSentences(text: string): string[] {
  if (!text.trim()) return [];
  const lines = text
    .split(/\n+/)
    .map((line) => line.replace(/^[-*•\d.)]+\s*/, '').trim())
    .filter((line) => line.length >= 12);

  const sentences: string[] = [];
  for (const line of lines) {
    const parts = line
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length >= 12);
    if (parts.length > 0) {
      sentences.push(...parts);
    } else if (line.length >= 12) {
      sentences.push(line);
    }
  }
  return sentences;
}

function summarizeTitle(sentence: string, fallbackPrefix: string, index: number): string {
  const cleaned = sentence.replace(/[.!?]+$/, '').trim();
  const words = cleaned.split(/\s+/);
  if (words.length <= 7) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  const short = words.slice(0, 7).join(' ');
  return short.charAt(0).toUpperCase() + short.slice(1) + '...';
}

function makeId(prefix: string, index: number): string {
  return `${prefix}-${index + 1}`;
}

/**
 * Verifies every supporting quote against the raw client text so non-verbatim
 * quotes are never displayed as exact client statements.
 */
export function verifySupportingQuotes(
  analysis: AnalysisResult,
  combinedText: string
): { sanitized: AnalysisResult; removedCount: number } {
  const normalizedSource = combinedText.replace(/\s+/g, ' ').trim().toLowerCase();
  let removedCount = 0;

  const isExactSubstring = (quote: string | null | undefined): boolean => {
    if (!quote || typeof quote !== 'string') return false;
    const normalizedQuote = quote.replace(/\s+/g, ' ').trim().toLowerCase();
    if (normalizedQuote.length < 3) return false;
    return normalizedSource.includes(normalizedQuote);
  };

  const requirements: RequirementItem[] = analysis.requirements.map((item) => {
    if (item.category === 'missing') {
      return { ...item, sourceQuote: null };
    }
    if (item.sourceQuote && isExactSubstring(item.sourceQuote)) {
      return item;
    }
    if (item.sourceQuote) {
      removedCount += 1;
    }
    return {
      ...item,
      sourceQuote: null,
      rationale: item.sourceQuote
        ? `${item.rationale} (Note: No exact verbatim substring match was found in the source text.)`
        : item.rationale,
    };
  });

  const vagueTerms: VagueTermItem[] = analysis.vagueTerms.filter((term) => {
    if (term.sourceQuote && isExactSubstring(term.sourceQuote)) {
      return true;
    }
    if (term.sourceQuote) {
      removedCount += 1;
    }
    return false;
  });

  return {
    sanitized: {
      ...analysis,
      requirements,
      vagueTerms,
    },
    removedCount,
  };
}

export function runRuleBasedAnalysis(input: ProjectInput): AnalysisResult {
  const combinedText = combineInputText(input);
  const sentences = splitSentences(combinedText);
  const projectName = input.projectName.trim() || 'this project';

  // 1. Detect vague language with exact verbatim sentence quotes
  const vagueTerms: VagueTermItem[] = [];
  const seenVagueKey = new Set<string>();

  for (const sentence of sentences) {
    for (const pattern of VAGUE_PATTERNS) {
      const match = sentence.match(pattern.regex);
      if (match) {
        const matchedText = match[0];
        const key = `${pattern.label}::${sentence.toLowerCase().slice(0, 48)}`;
        if (!seenVagueKey.has(key)) {
          seenVagueKey.add(key);
          vagueTerms.push({
            id: makeId('vague', vagueTerms.length),
            term: matchedText,
            sourceQuote: sentence,
            explanation: pattern.explanation,
            suggestedReplacement: pattern.suggestedReplacement,
          });
        }
      }
    }
  }

  // 2. Categorize Confirmed vs. Unclear requirements from actual sentences
  const requirements: RequirementItem[] = [];
  const confirmedItems: RequirementItem[] = [];
  const unclearItems: RequirementItem[] = [];

  for (const sentence of sentences) {
    const matchedVague = VAGUE_PATTERNS.filter((p) => p.regex.test(sentence));
    const hasConcreteSignal = CONCRETE_SIGNAL_REGEX.test(sentence);
    const wordCount = sentence.split(/\s+/).length;

    if (matchedVague.length > 0) {
      const termsList = matchedVague.map((p) => `"${p.label}"`).join(', ');
      const item: RequirementItem = {
        id: makeId('req', requirements.length),
        category: 'unclear',
        title: summarizeTitle(sentence, 'Unclear requirement', unclearItems.length),
        sourceQuote: sentence,
        rationale: `Contains subjective or unquantified phrasing (${termsList}) that could be interpreted differently during design and acceptance.`,
        suggestion: matchedVague[0].suggestedReplacement,
      };
      requirements.push(item);
      unclearItems.push(item);
    } else if (hasConcreteSignal && wordCount >= 5) {
      const item: RequirementItem = {
        id: makeId('req', requirements.length),
        category: 'confirmed',
        title: summarizeTitle(sentence, 'Confirmed requirement', confirmedItems.length),
        sourceQuote: sentence,
        rationale:
          'States a specific capability, deliverable, user role, format, or operational constraint directly in the request.',
        suggestion:
          'Confirm acceptance criteria and edge cases during sprint planning so this requirement stays locked.',
      };
      requirements.push(item);
      confirmedItems.push(item);
    } else if (wordCount >= 4) {
      const item: RequirementItem = {
        id: makeId('req', requirements.length),
        category: 'unclear',
        title: summarizeTitle(sentence, 'General statement', unclearItems.length),
        sourceQuote: sentence,
        rationale:
          'Expresses general intent or context without sufficient functional detail, boundaries, or measurable acceptance criteria.',
        suggestion:
          'Break this statement into specific user actions, inputs, outputs, and business rules.',
      };
      requirements.push(item);
      unclearItems.push(item);
    }
  }

  // Limit excessive extraction on huge inputs while keeping top relevant items
  const trimmedRequirements = requirements.slice(0, 18);

  // 3. Detect Missing critical areas (never invent source quotes)
  const missingItems: RequirementItem[] = [];
  const missingChecksTriggered: MissingAreaCheck[] = [];

  for (const check of MISSING_AREA_CHECKS) {
    if (!check.keywords.test(combinedText)) {
      const item: RequirementItem = {
        id: makeId('req', trimmedRequirements.length + missingItems.length),
        category: 'missing',
        title: check.title,
        sourceQuote: null,
        rationale: check.rationale,
        suggestion: check.suggestion,
      };
      missingItems.push(item);
      missingChecksTriggered.push(check);
    }
  }

  const allRequirements = [...trimmedRequirements, ...missingItems];

  // 4. Generate Prioritized Clarification Questions grounded in actual gaps/quotes
  const clarificationQuestions: ClarificationQuestion[] = [];
  const addedQuestions = new Set<string>();

  const pushQuestion = (
    priority: 'high' | 'medium' | 'low',
    question: string,
    context: string,
    relatedRequirementTitle?: string
  ) => {
    const normalized = question.toLowerCase();
    if (addedQuestions.has(normalized)) return;
    addedQuestions.add(normalized);
    clarificationQuestions.push({
      id: makeId('q', clarificationQuestions.length),
      priority,
      question,
      context,
      relatedRequirementTitle,
      resolved: false,
    });
  };

  for (const check of missingChecksTriggered) {
    pushQuestion(
      check.priority,
      check.questionTemplate(projectName),
      check.rationale,
      check.title
    );
  }

  for (const v of vagueTerms.slice(0, 6)) {
    pushQuestion(
      v.term.toLowerCase().includes('secure') || v.term.toLowerCase().includes('fast')
        ? 'high'
        : 'medium',
      `You requested something "${v.term}" — what measurable target or standard should define success here?`,
      `Detected in: "${v.sourceQuote}"`,
      `Clarify "${v.term}" requirement`
    );
  }

  for (const u of unclearItems.slice(0, 3)) {
    if (clarificationQuestions.length >= 14) break;
    if (!vagueTerms.some((v) => u.sourceQuote?.includes(v.sourceQuote))) {
      pushQuestion(
        'low',
        `Can you expand on "${u.title.replace(/\.\.\.$/, '')}" with concrete inputs, outputs, and edge cases?`,
        u.sourceQuote ? `From request: "${u.sourceQuote}"` : u.rationale,
        u.title
      );
    }
  }

  // Sort high -> medium -> low
  const priorityRank = { high: 0, medium: 1, low: 2 };
  clarificationQuestions.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority]);

  // 5. Build Structured Brief (all 10 sections)
  const confirmedSummary = trimmedRequirements
    .filter((r) => r.category === 'confirmed')
    .map((r) => (r.sourceQuote ? `${r.title} — "${r.sourceQuote}"` : r.title));

  const unclearSummary = trimmedRequirements
    .filter((r) => r.category === 'unclear')
    .map((r) => (r.sourceQuote ? `${r.title} — "${r.sourceQuote}"` : r.title));

  const missingSummary = missingItems.map((r) => `${r.title}: ${r.suggestion}`);

  const deliverables: string[] = [
    `Approved functional specification and scope baseline for ${projectName}`,
    'Information architecture, role permission matrix, and interactive UI wireframes',
    'Working application build deployed to a staging environment for review',
  ];
  if (confirmedSummary.some((s) => /report|export|pdf|csv|dashboard/i.test(s))) {
    deliverables.push('Configured reporting dashboards and validated export templates');
  }
  if (combinedText.match(/integrat|api|erp|crm|sync|database/i)) {
    deliverables.push('Integration mapping specification, error-handling docs, and sync verification logs');
  }
  deliverables.push('User acceptance test (UAT) checklist and handover documentation');

  const firstSentence = sentences[0] ?? input.description.trim();
  const structuredBrief: StructuredBrief = {
    projectOverview: `${projectName}${
      input.clientName.trim() ? ` for ${input.clientName.trim()}` : ''
    }: ${firstSentence}`,
    problemStatement:
      input.description.trim() ||
      `The client submitted an unstructured request for ${projectName} that requires clear functional scoping before implementation.`,
    objectives: [
      `Deliver a clearly scoped solution addressing the core request for ${projectName}.`,
      ...(confirmedSummary.length > 0
        ? [`Satisfy all ${confirmedSummary.length} confirmed requirements captured from the client brief.`]
        : ['Establish baseline functional requirements with key stakeholders before development begins.']),
      ...(unclearSummary.length + missingSummary.length > 0
        ? [
            `Resolve ${unclearSummary.length} ambiguous items and ${missingSummary.length} missing details prior to final cost/schedule lock.`,
          ]
        : []),
    ],
    confirmedRequirements:
      confirmedSummary.length > 0
        ? confirmedSummary
        : ['No fully specified requirements were confirmed in the initial submission.'],
    unclearRequirements:
      unclearSummary.length > 0
        ? unclearSummary
        : ['No ambiguous statements were flagged by the rule-based analyzer.'],
    missingInformation:
      missingSummary.length > 0
        ? missingSummary
        : ['All baseline project areas (timeline, budget, users, integrations, compliance, KPIs) were referenced.'],
    functionalRequirements:
      confirmedItems.length > 0
        ? confirmedItems.slice(0, 8).map((c) => c.sourceQuote ?? c.title)
        : sentences.slice(0, 5),
    suggestedDeliverables: deliverables,
    clarificationQuestions: clarificationQuestions.map(
      (q) => `[${q.priority.toUpperCase()}] ${q.question}`
    ),
    assumptions: [
      'Requirements not explicitly stated in the original client request are treated as out of scope until confirmed.',
      'Timeline, budget, and delivery commitments remain tentative until all High Priority clarification questions are resolved.',
      input.clientName.trim()
        ? `${input.clientName.trim()} will designate a single point of contact for requirement sign-off and UAT review.`
        : 'The client will designate a single point of contact for requirement sign-off and UAT review.',
      'This initial brief was generated by the rule-based fallback analyzer and should be reviewed by a project lead.',
    ],
  };

  return {
    requirements: allRequirements,
    vagueTerms,
    clarificationQuestions,
    structuredBrief,
  };
}
