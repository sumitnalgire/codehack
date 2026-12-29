import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import {
  combineInputText,
  runRuleBasedAnalysis,
  verifySupportingQuotes,
} from './src/lib/fallbackAnalyzer.ts';
import type { AnalysisResult, AnalyzeApiResponse, ProjectInput } from './src/lib/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MAX_TEXT_LENGTH = 20000;

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function normalizeGeminiResult(raw: unknown): AnalysisResult | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (
    !Array.isArray(obj.requirements) ||
    !Array.isArray(obj.vagueTerms) ||
    !Array.isArray(obj.clarificationQuestions) ||
    !obj.structuredBrief ||
    typeof obj.structuredBrief !== 'object'
  ) {
    return null;
  }

  const validCategories = new Set(['confirmed', 'unclear', 'missing']);
  const validPriorities = new Set(['high', 'medium', 'low']);

  const requirements = obj.requirements
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => {
      const cat = typeof item.category === 'string' && validCategories.has(item.category)
        ? (item.category as 'confirmed' | 'unclear' | 'missing')
        : 'unclear';
      return {
        id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `req-${idx + 1}`,
        category: cat,
        title: typeof item.title === 'string' ? item.title.trim() : 'Untitled requirement',
        sourceQuote:
          cat === 'missing'
            ? null
            : typeof item.sourceQuote === 'string' && item.sourceQuote.trim()
              ? item.sourceQuote.trim()
              : null,
        rationale: typeof item.rationale === 'string' ? item.rationale.trim() : '',
        suggestion: typeof item.suggestion === 'string' ? item.suggestion.trim() : '',
      };
    });

  const vagueTerms = obj.vagueTerms
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `vague-${idx + 1}`,
      term: typeof item.term === 'string' ? item.term.trim() : '',
      sourceQuote: typeof item.sourceQuote === 'string' ? item.sourceQuote.trim() : '',
      explanation: typeof item.explanation === 'string' ? item.explanation.trim() : '',
      suggestedReplacement:
        typeof item.suggestedReplacement === 'string' ? item.suggestedReplacement.trim() : '',
    }))
    .filter((item) => item.term.length > 0 && item.sourceQuote.length > 0);

  const clarificationQuestions = obj.clarificationQuestions
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `q-${idx + 1}`,
      priority:
        typeof item.priority === 'string' && validPriorities.has(item.priority)
          ? (item.priority as 'high' | 'medium' | 'low')
          : 'medium',
      question: typeof item.question === 'string' ? item.question.trim() : '',
      context: typeof item.context === 'string' ? item.context.trim() : '',
      relatedRequirementTitle:
        typeof item.relatedRequirementTitle === 'string'
          ? item.relatedRequirementTitle.trim()
          : undefined,
      resolved: false,
    }))
    .filter((q) => q.question.length > 0);

  const rank = { high: 0, medium: 1, low: 2 };
  clarificationQuestions.sort((a, b) => rank[a.priority] - rank[b.priority]);

  const brief = obj.structuredBrief as Record<string, unknown>;
  const strArray = (val: unknown): string[] =>
    Array.isArray(val) ? val.filter((v): v is string => typeof v === 'string' && v.trim().length > 0) : [];

  return {
    requirements,
    vagueTerms,
    clarificationQuestions,
    structuredBrief: {
      projectOverview: typeof brief.projectOverview === 'string' ? brief.projectOverview.trim() : '',
      problemStatement: typeof brief.problemStatement === 'string' ? brief.problemStatement.trim() : '',
      objectives: strArray(brief.objectives),
      confirmedRequirements: strArray(brief.confirmedRequirements),
      unclearRequirements: strArray(brief.unclearRequirements),
      missingInformation: strArray(brief.missingInformation),
      functionalRequirements: strArray(brief.functionalRequirements),
      suggestedDeliverables: strArray(brief.suggestedDeliverables),
      clarificationQuestions: strArray(brief.clarificationQuestions),
      assumptions: strArray(brief.assumptions),
    },
  };
}

async function analyzeWithGemini(ai: GoogleGenAI, input: ProjectInput): Promise<AnalysisResult> {
  const prompt = [
    'Analyze the following unstructured client project request for an industrial/business software engagement.',
    '',
    `Project Name: ${input.projectName}`,
    input.clientName ? `Client / Business: ${input.clientName}` : 'Client / Business: Not provided',
    '',
    'Project Description:',
    input.description,
    '',
    'Additional Requirements & Instructions:',
    input.requirements || '(None provided)',
    '',
    'Strict Rules:',
    '1. Categorize requirements into "confirmed" (clearly stated, concrete), "unclear" (ambiguous, vague, or insufficient detail), and "missing" (important information absent from the request such as timeline, budget, roles/permissions, integrations, compliance/security standards, success KPIs, acceptance criteria, or post-launch support).',
    '2. For EVERY "confirmed" and "unclear" requirement, sourceQuote MUST be an EXACT verbatim substring copied character-for-character from the Project Description or Additional Requirements above. Never invent or paraphrase quotes.',
    '3. For EVERY "missing" requirement, sourceQuote MUST be an empty string "".',
    '4. In vagueTerms, identify subjective/vague expressions (e.g., user-friendly, fast, modern, secure, affordable, easy to use, high performance, scalable, intuitive, seamless, ASAP, robust, simple, flexible, real-time, mobile-friendly) with an EXACT verbatim sourceQuote sentence or phrase containing the term, why it causes rework/ambiguity, and a measurable replacement.',
    '5. Generate specific, prioritized clarificationQuestions (priority: "high", "medium", or "low") tied directly to the unclear and missing items discovered above.',
    '6. Produce all 10 fields of structuredBrief clearly and concisely in professional business English. Do not fabricate client commitments, budgets, or deadlines not stated in the request.',
  ].join('\n');

  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(
      () => reject(new Error('Gemini analysis request timed out after 20 seconds.')),
      20000
    );
  });

  const jsonContract =
    'Return ONLY a single valid raw JSON object (no markdown fences, no commentary) with exact keys: ' +
    '{"requirements":[{"id":"req-1","category":"confirmed|unclear|missing","title":"short title","sourceQuote":"exact verbatim substring or empty string for missing","rationale":"1 concise sentence","suggestion":"1 concise sentence"}],' +
    '"vagueTerms":[{"id":"vague-1","term":"exact vague word/phrase","sourceQuote":"exact verbatim sentence or clause","explanation":"1 concise sentence","suggestedReplacement":"1 concise sentence"}],' +
    '"clarificationQuestions":[{"id":"q-1","priority":"high|medium|low","question":"concise question","context":"short reference"}],' +
    '"structuredBrief":{"projectOverview":"2 sentences","problemStatement":"2 sentences","objectives":["concise item"],"confirmedRequirements":["concise item"],"unclearRequirements":["concise item"],"missingInformation":["concise item"],"functionalRequirements":["concise item"],"suggestedDeliverables":["concise item"],"clarificationQuestions":["concise item"],"assumptions":["concise item"]}}. ' +
    'Be concise: max 9 requirements (include confirmed, unclear, missing), max 6 vagueTerms, max 8 clarificationQuestions, and max 4 items per brief array.';

  let interaction;
  try {
    interaction = await Promise.race([
      ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        system_instruction:
          'You are BriefReady, a senior business analyst and solutions architect. ' +
          'Never invent quotes or unstated client facts. ' +
          jsonContract,
        input: prompt,
        store: false,
      }),
      timeoutPromise,
    ]);
  } finally {
    if (timerId) clearTimeout(timerId);
  }

  let text = interaction.output_text?.trim() || '';
  if (text.startsWith('```')) {
    text = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  if (!text) {
    throw new Error('Gemini returned an empty response.');
  }

  const parsed = JSON.parse(text);
  const normalized = normalizeGeminiResult(parsed);
  if (!normalized || normalized.requirements.length === 0) {
    throw new Error('Gemini returned an incomplete analysis structure.');
  }
  return normalized;
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const geminiConfigured = Boolean(apiKey && apiKey !== 'MY_GEMINI_API_KEY');
    res.json({ status: 'ok', geminiConfigured });
  });

  app.post('/api/analyze', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }

    const input: ProjectInput = {
      projectName: sanitizeString(body.projectName, 160),
      clientName: sanitizeString(body.clientName, 160),
      description: sanitizeString(body.description, MAX_TEXT_LENGTH),
      requirements: sanitizeString(body.requirements, MAX_TEXT_LENGTH),
    };

    if (!input.projectName) {
      res.status(400).json({ error: 'Project name is required.' });
      return;
    }
    if (input.description.length < 15 && input.requirements.length < 15) {
      res.status(400).json({
        error: 'Please provide a project description or requirements (at least 15 characters).',
      });
      return;
    }

    const combinedText = combineInputText(input);
    const ai = getGeminiClient();

    if (ai) {
      try {
        const geminiAnalysis = await analyzeWithGemini(ai, input);
        const { sanitized, removedCount } = verifySupportingQuotes(geminiAnalysis, combinedText);
        const response: AnalyzeApiResponse = {
          engine: 'gemini',
          engineDetail: 'Analyzed by Gemini AI (server-side) with verbatim quote verification.',
          analysis: sanitized,
          quotesVerified: true,
          removedUnverifiedQuotes: removedCount,
        };
        res.json(response);
        return;
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Upstream AI service error';
        console.warn('[BriefReady] Gemini analysis failed, falling back to rule-based engine:', message);
        const fallbackAnalysis = runRuleBasedAnalysis(input);
        const response: AnalyzeApiResponse = {
          engine: 'rule-based-fallback',
          engineDetail:
            'Gemini AI was temporarily unavailable, so this analysis was generated by the transparent rule-based fallback analyzer.',
          analysis: fallbackAnalysis,
          quotesVerified: true,
          removedUnverifiedQuotes: 0,
        };
        res.json(response);
        return;
      }
    }

    const fallbackAnalysis = runRuleBasedAnalysis(input);
    const response: AnalyzeApiResponse = {
      engine: 'rule-based-fallback',
      engineDetail:
        'Gemini API credentials are not configured in this environment, so this analysis was generated by the transparent rule-based fallback analyzer.',
      analysis: fallbackAnalysis,
      quotesVerified: true,
      removedUnverifiedQuotes: 0,
    };
    res.json(response);
  });

  // Catch unknown /api routes cleanly as JSON
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    resFallbackWarning();
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[BriefReady] Server listening on http://localhost:${PORT} (${isProd ? 'production' : 'development'})`);
  });
}

function resFallbackWarning() {
  console.warn('[BriefReady] dist directory not found. Run "npm run build" before starting in production.');
}

createServer().catch((err) => {
  console.error('[BriefReady] Failed to start server:', err);
  process.exit(1);
});
