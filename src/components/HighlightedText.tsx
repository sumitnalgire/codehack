import type { ReactNode } from 'react';
import type { VagueTermItem } from '../lib/types';

interface HighlightedTextProps {
  text: string;
  vagueTerms: VagueTermItem[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely highlights detected vague phrases using React nodes (no raw HTML injection).
 */
export function HighlightedText({ text, vagueTerms }: HighlightedTextProps) {
  if (!text) return null;
  const uniqueTerms = Array.from(
    new Set(
      vagueTerms
        .map((v) => v.term.trim())
        .filter((t) => t.length >= 2)
    )
  ).sort((a, b) => b.length - a.length);

  if (uniqueTerms.length === 0) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  const pattern = new RegExp(`(${uniqueTerms.map(escapeRegExp).join('|')})`, 'gi');
  const parts = text.split(pattern);
  const lowerSet = new Set(uniqueTerms.map((t) => t.toLowerCase()));

  const nodes: ReactNode[] = parts.map((part, idx) => {
    if (lowerSet.has(part.toLowerCase())) {
      return (
        <mark
          key={idx}
          className="rounded bg-amber-500/20 px-1 py-0.5 text-amber-200 underline decoration-amber-400/70 underline-offset-2"
        >
          {part}
        </mark>
      );
    }
    return <span key={idx}>{part}</span>;
  });

  return <span className="whitespace-pre-wrap">{nodes}</span>;
}
