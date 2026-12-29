import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateReadiness, getReadinessStatus } from './readiness.ts';
import {
  combineInputText,
  runRuleBasedAnalysis,
  verifySupportingQuotes,
} from './fallbackAnalyzer.ts';
import { SAMPLE_REQUESTS } from './sampleProjects.ts';
import type { AnalysisResult } from './types.ts';

test('getReadinessStatus maps thresholds accurately', () => {
  assert.equal(getReadinessStatus(92), 'Ready for Kickoff');
  assert.equal(getReadinessStatus(80), 'Ready for Kickoff');
  assert.equal(getReadinessStatus(79), 'Needs Minor Clarification');
  assert.equal(getReadinessStatus(60), 'Needs Minor Clarification');
  assert.equal(getReadinessStatus(59), 'Clarification Required');
  assert.equal(getReadinessStatus(40), 'Clarification Required');
  assert.equal(getReadinessStatus(39), 'Incomplete Brief');
  assert.equal(getReadinessStatus(0), 'Incomplete Brief');
});

test('calculateReadiness computes exact 40/30/30 weighted formula', () => {
  const analysis: AnalysisResult = {
    requirements: [
      { id: '1', category: 'confirmed', title: 'C1', sourceQuote: 'q', rationale: 'r', suggestion: 's' },
      { id: '2', category: 'confirmed', title: 'C2', sourceQuote: 'q', rationale: 'r', suggestion: 's' },
      { id: '3', category: 'unclear', title: 'U1', sourceQuote: 'q', rationale: 'r', suggestion: 's' },
      { id: '4', category: 'missing', title: 'M1', sourceQuote: null, rationale: 'r', suggestion: 's' },
    ],
    vagueTerms: [],
    clarificationQuestions: [
      { id: 'q1', priority: 'high', question: 'Q1', context: 'c', resolved: true },
      { id: 'q2', priority: 'medium', question: 'Q2', context: 'c', resolved: false },
    ],
    structuredBrief: {
      projectOverview: '',
      problemStatement: '',
      objectives: [],
      confirmedRequirements: [],
      unclearRequirements: [],
      missingInformation: [],
      functionalRequirements: [],
      suggestedDeliverables: [],
      clarificationQuestions: [],
      assumptions: [],
    },
  };

  const r = calculateReadiness(analysis);
  // clarity = 2/4 = 50, missingCoverage = 100 - 1*15 = 85, questionResolution = 1/2 = 50
  // overall = round(50*0.4 + 85*0.3 + 50*0.3) = round(20 + 25.5 + 15) = 61
  assert.equal(r.requirementClarityScore, 50);
  assert.equal(r.missingCoverageScore, 85);
  assert.equal(r.questionResolutionScore, 50);
  assert.equal(r.overallScore, 61);
  assert.equal(r.status, 'Needs Minor Clarification');
  assert.equal(r.counts.unresolvedQuestions, 1);
  assert.equal(r.counts.highPriorityUnresolved, 0);
});

test('calculateReadiness handles empty analysis gracefully', () => {
  const empty: AnalysisResult = {
    requirements: [],
    vagueTerms: [],
    clarificationQuestions: [],
    structuredBrief: {
      projectOverview: '',
      problemStatement: '',
      objectives: [],
      confirmedRequirements: [],
      unclearRequirements: [],
      missingInformation: [],
      functionalRequirements: [],
      suggestedDeliverables: [],
      clarificationQuestions: [],
      assumptions: [],
    },
  };
  const r = calculateReadiness(empty);
  assert.equal(r.overallScore, 0);
  assert.equal(r.status, 'Incomplete Brief');
});

test('runRuleBasedAnalysis detects vague terms and preserves verbatim quotes only', () => {
  const sample = SAMPLE_REQUESTS[0].input;
  const combined = combineInputText(sample);
  const result = runRuleBasedAnalysis(sample);

  assert.ok(result.requirements.some((r) => r.category === 'confirmed'));
  assert.ok(result.requirements.some((r) => r.category === 'unclear'));
  assert.ok(result.requirements.some((r) => r.category === 'missing'));

  // Check vague language detection covers requested terms
  const detectedLower = result.vagueTerms.map((v) => v.term.toLowerCase());
  for (const expected of ['user-friendly', 'fast', 'modern', 'secure', 'affordable', 'easy to use', 'high performance']) {
    assert.ok(
      detectedLower.some((d) => d.includes(expected)),
      `Expected vague term "${expected}" to be detected, got: ${detectedLower.join(', ')}`
    );
  }

  // Every non-missing quote must be an exact substring of the submitted text
  const normalizedSource = combined.replace(/\s+/g, ' ').toLowerCase();
  for (const req of result.requirements) {
    if (req.category === 'missing') {
      assert.equal(req.sourceQuote, null);
    } else if (req.sourceQuote) {
      assert.ok(
        normalizedSource.includes(req.sourceQuote.replace(/\s+/g, ' ').toLowerCase()),
        `Quote not found verbatim: ${req.sourceQuote}`
      );
    }
  }

  // Questions exist and are sorted high -> medium -> low
  assert.ok(result.clarificationQuestions.length >= 3);
  const rank = { high: 0, medium: 1, low: 2 };
  for (let i = 1; i < result.clarificationQuestions.length; i += 1) {
    assert.ok(
      rank[result.clarificationQuestions[i].priority] >=
        rank[result.clarificationQuestions[i - 1].priority]
    );
  }

  // All 10 brief sections populated
  const b = result.structuredBrief;
  assert.ok(b.projectOverview.length > 0);
  assert.ok(b.problemStatement.length > 0);
  assert.ok(b.objectives.length > 0);
  assert.ok(b.confirmedRequirements.length > 0);
  assert.ok(b.unclearRequirements.length > 0);
  assert.ok(b.missingInformation.length > 0);
  assert.ok(b.functionalRequirements.length > 0);
  assert.ok(b.suggestedDeliverables.length > 0);
  assert.ok(b.clarificationQuestions.length > 0);
  assert.ok(b.assumptions.length > 0);
});

test('verifySupportingQuotes strips fabricated non-verbatim quotes', () => {
  const source = 'We need a fast dashboard that exports weekly PDF reports.';
  const raw: AnalysisResult = {
    requirements: [
      {
        id: '1',
        category: 'confirmed',
        title: 'PDF export',
        sourceQuote: 'exports weekly PDF reports',
        rationale: 'Explicit',
        suggestion: 'Define template',
      },
      {
        id: '2',
        category: 'confirmed',
        title: 'Hallucinated SSO',
        sourceQuote: 'must support SAML 2.0 enterprise SSO',
        rationale: 'Invented quote test',
        suggestion: 'Verify',
      },
    ],
    vagueTerms: [
      {
        id: 'v1',
        term: 'fast',
        sourceQuote: 'We need a fast dashboard',
        explanation: 'Unquantified',
        suggestedReplacement: '<2s load',
      },
      {
        id: 'v2',
        term: 'modern',
        sourceQuote: 'completely fabricated quote',
        explanation: 'Should be removed',
        suggestedReplacement: 'Design guide',
      },
    ],
    clarificationQuestions: [],
    structuredBrief: {
      projectOverview: '',
      problemStatement: '',
      objectives: [],
      confirmedRequirements: [],
      unclearRequirements: [],
      missingInformation: [],
      functionalRequirements: [],
      suggestedDeliverables: [],
      clarificationQuestions: [],
      assumptions: [],
    },
  };

  const { sanitized, removedCount } = verifySupportingQuotes(raw, source);
  assert.equal(removedCount, 2);
  assert.equal(sanitized.requirements[0].sourceQuote, 'exports weekly PDF reports');
  assert.equal(sanitized.requirements[1].sourceQuote, null);
  assert.equal(sanitized.vagueTerms.length, 1);
  assert.equal(sanitized.vagueTerms[0].term, 'fast');
});
