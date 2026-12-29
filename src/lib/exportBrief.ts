import { jsPDF } from 'jspdf';
import { calculateReadiness } from './readiness';
import type { ProjectRecord } from './types';

function safeFileName(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'project-brief';
}

export function formatBriefAsText(project: ProjectRecord): string {
  const readiness = calculateReadiness(project.analysis);
  const b = project.analysis.structuredBrief;
  const lines: string[] = [];

  const addSection = (title: string, content: string | string[]) => {
    lines.push(`\n## ${title}`);
    if (Array.isArray(content)) {
      if (content.length === 0) {
        lines.push('- None listed.');
      } else {
        content.forEach((item) => lines.push(`- ${item}`));
      }
    } else {
      lines.push(content || 'Not specified.');
    }
  };

  lines.push(`# ${project.input.projectName}`);
  if (project.input.clientName.trim()) {
    lines.push(`Client / Business: ${project.input.clientName.trim()}`);
  }
  lines.push(
    `Analysis Engine: ${
      project.engine === 'gemini' ? 'Gemini AI' : 'Rule-Based Fallback Analyzer'
    }`
  );
  lines.push(
    `Readiness Indicator: ${readiness.overallScore}% (${readiness.status}) — Internal heuristic, not an industry standard`
  );
  lines.push(`Last Updated: ${new Date(project.updatedAt).toLocaleString()}`);

  addSection('Project Overview', b.projectOverview);
  addSection('Problem Statement', b.problemStatement);
  addSection('Objectives', b.objectives);
  addSection('Confirmed Requirements', b.confirmedRequirements);
  addSection('Unclear Requirements', b.unclearRequirements);
  addSection('Missing Information', b.missingInformation);
  addSection('Functional Requirements', b.functionalRequirements);
  addSection('Suggested Deliverables', b.suggestedDeliverables);
  addSection('Clarification Questions', b.clarificationQuestions);
  addSection('Assumptions', b.assumptions);

  if (project.analysis.vagueTerms.length > 0) {
    lines.push('\n## Detected Vague Language');
    project.analysis.vagueTerms.forEach((t) => {
      lines.push(`- "${t.term}" (Quote: "${t.sourceQuote}") — ${t.explanation}`);
    });
  }

  return lines.join('\n').trim();
}

export function downloadProjectJson(project: ProjectRecord): void {
  const readiness = calculateReadiness(project.analysis);
  const payload = {
    exportedAt: new Date().toISOString(),
    product: 'BriefReady — Project Brief Analyzer',
    readinessDisclaimer:
      'Readiness score is an internal weighted heuristic indicator, not a verified industry standard.',
    readiness,
    project,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${safeFileName(project.input.projectName)}-briefready.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadProjectPdf(project: ProjectRecord): void {
  const readiness = calculateReadiness(project.analysis);
  const b = project.analysis.structuredBrief;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 0;

  // Header band
  doc.setFillColor(11, 17, 32);
  doc.rect(0, 0, pageWidth, 108, 'F');
  doc.setFillColor(6, 182, 212);
  doc.rect(0, 105, pageWidth, 3, 'F');

  doc.setTextColor(34, 211, 238);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('BRIEFREADY  ·  STRUCTURED PROJECT BRIEF', margin, 32);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(19);
  const titleLines = doc.splitTextToSize(project.input.projectName, maxWidth);
  doc.text(titleLines.slice(0, 2), margin, 58);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const clientMeta = project.input.clientName.trim()
    ? `Client: ${project.input.clientName.trim()}  ·  `
    : '';
  const engineLabel =
    project.engine === 'gemini' ? 'Gemini AI' : 'Rule-Based Fallback';
  doc.text(
    `${clientMeta}Engine: ${engineLabel}  ·  Updated: ${new Date(
      project.updatedAt
    ).toLocaleDateString()}`,
    margin,
    88
  );

  y = 132;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 52) {
      doc.addPage();
      y = 48;
    }
  };

  // Readiness Summary Strip
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, maxWidth, 62, 6, 6, 'FD');

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(
    `Readiness Indicator: ${readiness.overallScore}% — ${readiness.status}`,
    margin + 14,
    y + 22
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Clarity (40%): ${readiness.requirementClarityScore}%   ·   Missing Info Coverage (30%): ${readiness.missingCoverageScore}%   ·   Questions Resolved (30%): ${readiness.questionResolutionScore}%`,
    margin + 14,
    y + 39
  );
  doc.text(
    'Note: Weighted internal heuristic score — not a verified industry standard.',
    margin + 14,
    y + 52
  );

  y += 84;

  const renderSection = (heading: string, content: string | string[]) => {
    ensureSpace(44);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.setTextColor(79, 70, 229);
    doc.text(heading, margin, y);
    y += 6;
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(30, 41, 59);

    if (Array.isArray(content)) {
      const items = content.length > 0 ? content : ['None listed.'];
      for (const item of items) {
        const wrapped = doc.splitTextToSize(`•  ${item}`, maxWidth - 8);
        ensureSpace(wrapped.length * 13 + 6);
        doc.text(wrapped, margin + 4, y);
        y += wrapped.length * 13 + 5;
      }
    } else {
      const wrapped = doc.splitTextToSize(content || 'Not specified.', maxWidth);
      ensureSpace(wrapped.length * 13.5 + 8);
      doc.text(wrapped, margin, y);
      y += wrapped.length * 13.5 + 6;
    }
    y += 12;
  };

  renderSection('1. Project Overview', b.projectOverview);
  renderSection('2. Problem Statement', b.problemStatement);
  renderSection('3. Objectives', b.objectives);
  renderSection('4. Confirmed Requirements', b.confirmedRequirements);
  renderSection('5. Unclear Requirements', b.unclearRequirements);
  renderSection('6. Missing Information', b.missingInformation);
  renderSection('7. Functional Requirements', b.functionalRequirements);
  renderSection('8. Suggested Deliverables', b.suggestedDeliverables);
  renderSection('9. Clarification Questions', b.clarificationQuestions);
  renderSection('10. Assumptions', b.assumptions);

  if (project.analysis.vagueTerms.length > 0) {
    renderSection(
      'Appendix: Flagged Vague Language',
      project.analysis.vagueTerms.map(
        (t) => `"${t.term}" — ${t.explanation} (Source: "${t.sourceQuote}")`
      )
    );
  }

  // Page footers
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Generated by BriefReady  ·  Page ${i} of ${pageCount}`,
      pageWidth / 2,
      pageHeight - 24,
      { align: 'center' }
    );
  }

  doc.save(`${safeFileName(project.input.projectName)}-brief.pdf`);
}
