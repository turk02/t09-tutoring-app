import { createHash } from "node:crypto";
import { domains, type Domain, type FrameworkSnapshot, type Strategy } from "./framework";

interface Paragraph {
  elements?: { textRun?: { content?: string; textStyle?: { bold?: boolean } } }[];
  paragraphStyle?: { namedStyleType?: string };
}
interface Element { paragraph?: Paragraph; table?: { tableRows?: { tableCells?: { content?: Element[] }[] }[] } }
interface Tab { documentTab?: { body?: { content?: Element[] } }; childTabs?: Tab[] }
export interface GoogleDocument { documentId?: string; title?: string; revisionId?: string; body?: { content?: Element[] }; tabs?: Tab[] }
interface Line { text: string; heading: boolean; level: number }

function documentLines(document: GoogleDocument): Line[] {
  const lines: Line[] = [];
  function elements(items: Element[] = []) {
    for (const item of items) {
      if (item.paragraph) {
        const runs = item.paragraph.elements?.flatMap(e => e.textRun ? [e.textRun] : []) ?? [];
        const text = runs.map(r => r.content ?? "").join("").trim();
        const style = item.paragraph.paragraphStyle?.namedStyleType ?? "";
        if (text) lines.push({ text, heading: /HEADING_/.test(style) || runs.filter(r => r.content?.trim()).every(r => r.textStyle?.bold), level: Number(style.match(/HEADING_(\d)/)?.[1] ?? text.match(/^(#+)\s/)?.[1].length ?? 0) });
      }
      for (const row of item.table?.tableRows ?? []) for (const cell of row.tableCells ?? []) elements(cell.content);
    }
  }
  function tabs(items: Tab[] = []) { for (const tab of items) { elements(tab.documentTab?.body?.content); tabs(tab.childTabs); } }
  if (document.tabs?.length) tabs(document.tabs); else elements(document.body?.content);
  return lines;
}

/** Extract headings and verbatim paragraphs, never generated or bundled teaching text. */
export function parseFrameworkDocument(document: GoogleDocument, documentId: string, fetchedAt = new Date().toISOString()): FrameworkSnapshot {
  const lines = documentLines(document);
  const strategies: Strategy[] = [];
  const introduction: string[] = [];
  const domainIntroductions: Partial<Record<Domain, string>> = {};
  let domain: Domain | undefined;
  let domainLevel = 0;
  let current: Strategy | undefined;
  for (const line of lines) {
    const clean = line.text.replace(/^#+\s*/, "").trim();
    const domainMatch = clean.match(/^(?:(?:Domain\s*)?[1-6][.):\s–—-]*)?(Understand|Connect|Regulate|Guide|Empower|Develop)(?:\s*[:–—-].*|\s*\([^)]*\))?$/i);
    if (domainMatch) {
      domain = domains.find(d => d.toLowerCase() === domainMatch[1].toLowerCase()); domainLevel = line.level; current = undefined; continue;
    }
    if (/^(?:Intended (?:developmental )?outcomes|References|Framework (?:rationale|limitations))$/i.test(clean)) { domain = undefined; current = undefined; continue; }
    if (line.level && domainLevel && line.level <= domainLevel) { domain = undefined; current = undefined; continue; }
    const field = /^(?:what|why|when|how|example|purpose|rationale|key idea|research|practice)\b.*:/i.test(clean) || /^(?:what(?: it is)?|why(?: it matters)?|when(?: to use it)?|how|examples?)$/i.test(clean);
    const numbered = /^(?:Strategy\s+)?\d{1,2}[.):]\s+/.test(clean);
    if (domain && !field && (line.heading || numbered || /^###\s/.test(line.text)) && clean.length < 180) {
      const title = clean.replace(/^(?:Strategy\s+)?\d{1,2}[.):]\s+/, "");
      current = { id: `${domain.toLowerCase()}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, domain, title, text: "" };
      strategies.push(current);
    } else if (current) current.text += (current.text ? "\n\n" : "") + line.text;
    else if (domain) domainIntroductions[domain] = [domainIntroductions[domain], line.text].filter(Boolean).join("\n\n");
    else if (!strategies.length) introduction.push(line.text);
  }
  if (strategies.length !== 15 || new Set(strategies.map(s => s.id)).size !== 15 || domains.some(d => !strategies.some(s => s.domain === d)) || strategies.some(s => !s.text.trim())) {
    throw new Error("The framework needs six domain headings and fifteen strategy headings with content.");
  }
  const text = lines.map(l => l.text).join("\n\n");
  return { documentId, title: document.title ?? "Developmental Communication Framework", revision: createHash("sha256").update(text).digest("hex"), fetchedAt, text, introduction: introduction.join("\n\n"), domainIntroductions, strategies };
}

/** Shared-link exports retain numbered strategy headings; no public sharing changes are made. */
export function parseFrameworkText(text: string, documentId: string, fetchedAt?: string) {
  if (/<(?:!doctype|html|head)\b/i.test(text) || text.length > 200000) throw new Error("Not a framework text export");
  return parseFrameworkDocument({ documentId, body: { content: text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(s => s.trim()).map(content => ({ paragraph: { elements: [{ textRun: { content } }] } })) } }, documentId, fetchedAt);
}

export function isFrameworkSnapshot(value: unknown, documentId: string): value is FrameworkSnapshot {
  if (!value || typeof value !== "object") return false;
  const s = value as FrameworkSnapshot;
  return s.documentId === documentId && typeof s.text === "string" && typeof s.title === "string" && typeof s.introduction === "string" && !!s.domainIntroductions &&
    typeof s.revision === "string" && s.revision === createHash("sha256").update(s.text).digest("hex") &&
    Number.isFinite(Date.parse(s.fetchedAt)) && Array.isArray(s.strategies) && s.strategies.length === 15 &&
    new Set(s.strategies.map(s => s.id)).size === 15 && domains.every(d => s.strategies.some(s => s.domain === d)) &&
    s.strategies.every(strategy => typeof strategy.id === "string" && typeof strategy.title === "string" && s.text.includes(strategy.title) && typeof strategy.text === "string" && !!strategy.text.trim() && strategy.text.split("\n\n").every(p => s.text.includes(p)));
}
