// The Autopilot Log — types, validation and helpers. Entries live in content/log/entries.ts.
// Validation runs when the /log page and /api/v1/log load (so `next build` fails on a bad
// entry) and again in scripts/tests/log.test.mjs. Nothing here may invent data: every
// entry needs a real source URL and a real date.
import { companies, stackLayers, stackTools, type StackCategory } from "./data.ts";

export const LOG_TYPES = [
  "launch",
  "funding",
  "pricing",
  "acquisition",
  "index-added",
  "experiment",
  "report",
  "milestone",
] as const;
export type LogType = (typeof LOG_TYPES)[number];

export const LOG_TYPE_LABELS: Record<LogType, string> = {
  launch: "Launch",
  funding: "Funding",
  pricing: "Pricing",
  acquisition: "Acquisition",
  "index-added": "Index added",
  experiment: "Experiment",
  report: "Report",
  milestone: "Milestone",
};

export type LogEntry = {
  /** Unique, stable, lowercase slug. Convention: YYYY-MM[-DD]-short-name. */
  id: string;
  /** YYYY-MM-DD, or YYYY-MM when only the month is documented. Never guess a day. */
  date: string;
  title: string;
  /** One line, plain text. */
  summary: string;
  type: LogType;
  /** Index company slug (must exist in lib/data.ts). Also gives the entry its /companies/<slug> link. */
  company?: string;
  /** Stack tool name exactly as in lib/data.ts stackTools. */
  tool?: string;
  /** Stack layer key. If `tool` is set it must equal that tool's category. */
  layer?: StackCategory;
  /** Entity label for things outside the index (e.g. "Guinndex"). Optional when company/tool is set. */
  subject?: string;
  /** A real, public, https source for the claim. */
  source: { name: string; url: string };
};

export const LOG_LAYERS = stackLayers.map((l) => ({ key: l.key, label: l.label }));

const DATE_RE = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/;

/** True for a real calendar date in YYYY-MM-DD or YYYY-MM form, not in the future. */
export function isValidLogDate(date: string, now = new Date()): boolean {
  const m = DATE_RE.exec(date);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), m[3] ? Number(m[3]) : null];
  if (y < 2020 || mo < 1 || mo > 12) return false;
  if (d !== null) {
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return false;
    return dt.getTime() <= now.getTime() + 24 * 3600 * 1000;
  }
  return Date.UTC(y, mo - 1, 1) <= now.getTime();
}

function isRealHttpsUrl(value: string): boolean {
  try {
    const u = new URL(value);
    if (u.protocol !== "https:") return false;
    if (!u.hostname.includes(".") || /^(localhost|127\.|10\.|192\.168\.)/.test(u.hostname)) return false;
    return !/example\.(com|org|net)$/.test(u.hostname);
  } catch {
    return false;
  }
}

// Public-positioning guard (AGENTS.md): the Log never mentions Autopilot Index's
// own sale or exit, or Dealroom. Third-party company sales and acquisition talks
// are allowed. "Dealroom" is always blocked (it is our product, not a news beat).
const DEALROOM_RE = /dealroom/i;
const SALE_EXIT_RE = /\b(sale|exit)\b/i;
const OUR_SALE_RE = /autopilot\s*index|autopilotindex|\bour\s+(own\s+)?(sale|exit)\b/i;

/** Returns a list of human-readable problems; empty means valid. */
export function validateLogEntries(entries: readonly LogEntry[], now = new Date()): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  const slugs = new Set(companies.map((c) => c.slug));
  const tools = new Map(stackTools.map((t) => [t.name, t.category]));
  const layerKeys = new Set<string>(stackLayers.map((l) => l.key));
  const types = new Set<string>(LOG_TYPES);

  entries.forEach((e, i) => {
    const at = `entry #${i + 1} (${e?.id ?? "no id"})`;
    const bad = (msg: string) => errors.push(`${at}: ${msg}`);
    if (!e.id || !/^[a-z0-9][a-z0-9-]{2,80}$/.test(e.id)) bad("id must be a lowercase slug (a-z, 0-9, -)");
    if (ids.has(e.id)) bad("duplicate id");
    ids.add(e.id);
    if (!isValidLogDate(e.date, now)) bad(`date "${e.date}" must be a real YYYY-MM-DD or YYYY-MM date, not in the future`);
    if (!e.title?.trim() || e.title.length > 140) bad("title is required (max 140 chars)");
    if (!e.summary?.trim() || e.summary.length > 280 || /[\r\n]/.test(e.summary)) bad("summary is required, one line, max 280 chars");
    if (!types.has(e.type)) bad(`unknown type "${e.type}" (allowed: ${LOG_TYPES.join(", ")})`);
    if (!e.source?.name?.trim()) bad("source.name is required");
    if (!e.source?.url || !isRealHttpsUrl(e.source.url)) bad("source.url must be a real https URL");
    if (e.company !== undefined && !slugs.has(e.company)) bad(`company "${e.company}" is not an index slug in lib/data.ts`);
    if (e.tool !== undefined) {
      if (!tools.has(e.tool)) bad(`tool "${e.tool}" is not a stack tool name in lib/data.ts`);
      else if (e.layer !== undefined && tools.get(e.tool) !== e.layer) bad(`layer "${e.layer}" does not match tool "${e.tool}" (${tools.get(e.tool)})`);
    }
    if (e.layer !== undefined && !layerKeys.has(e.layer)) bad(`unknown layer "${e.layer}" (allowed: ${[...layerKeys].join(", ")})`);
    if (!e.company && !e.tool && !e.subject?.trim()) bad("needs an entity: company, tool or subject");
    const wording = `${e.title} ${e.summary} ${e.subject ?? ""} ${e.source?.name ?? ""} ${e.source?.url ?? ""}`;
    if (DEALROOM_RE.test(wording)) bad("must not mention Dealroom");
    // sale/exit is fine for third-party companies; blocked when the entry is about us.
    if (SALE_EXIT_RE.test(wording) && OUR_SALE_RE.test(wording)) bad("must not mention Autopilot Index's own sale or exit");
  });
  return errors;
}

export function assertValidLogEntries(entries: readonly LogEntry[]): void {
  const errors = validateLogEntries(entries);
  if (errors.length) throw new Error(`content/log/entries.ts is invalid:\n- ${errors.join("\n- ")}`);
}

// Month-only dates sort after every dated day of that month.
const sortKey = (date: string) => (date.length === 7 ? `${date}-00` : date);

export function sortLogEntries(entries: readonly LogEntry[]): LogEntry[] {
  return [...entries].sort((a, b) => sortKey(b.date).localeCompare(sortKey(a.date)) || a.id.localeCompare(b.id));
}

export type ResolvedLogEntry = LogEntry & {
  entity: string;
  /** Internal index page, when one exists (/companies/<slug>). */
  indexPath: string | null;
  layerLabel: string | null;
  typeLabel: string;
  monthKey: string;
};

const companyBySlug = new Map(companies.map((c) => [c.slug, c.name]));
const layerLabel = new Map(stackLayers.map((l) => [l.key, l.label]));

export function resolveLogEntries(entries: readonly LogEntry[]): ResolvedLogEntry[] {
  return sortLogEntries(entries).map((e) => ({
    ...e,
    entity: (e.company ? companyBySlug.get(e.company) : undefined) ?? e.tool ?? e.subject ?? "",
    indexPath: e.company ? `/companies/${e.company}` : null,
    layerLabel: e.layer ? (layerLabel.get(e.layer) ?? null) : null,
    typeLabel: LOG_TYPE_LABELS[e.type],
    monthKey: e.date.slice(0, 7),
  }));
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export const monthHeading = (monthKey: string) => `${MONTH_NAMES[Number(monthKey.slice(5, 7)) - 1]} ${monthKey.slice(0, 4)}`;
export function dayLabel(date: string): string {
  if (date.length === 7) return "Month";
  return `${MONTH_NAMES[Number(date.slice(5, 7)) - 1].slice(0, 3)} ${Number(date.slice(8, 10))}`;
}
