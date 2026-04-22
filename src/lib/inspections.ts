import inspectionsData from "@/data/inspections.json";

export type RawRow = Record<string, string | number | null>;

export interface Inspection {
  id: string; // unique row id
  timestamp: string;
  timestampDate: Date | null;
  assistant: string;
  supervisor: string;
  company: "سنا" | "ركين" | "أخرى";
  companyFull: string;
  siteId: string;
  notes: string;
  overallScore: number; // 0-100
  missingItems: { name: string; score: number }[];
  checklist: { name: string; score: number | null; raw: string | number | null }[];
}

const COL_TIMESTAMP = "طابع زمني";
const COL_ASSISTANT = "المعاون";
const COL_SUPERVISOR_1 = "المراقب";
const COL_SUPERVISOR_2 = "المراقب  2";
const COL_COMPANY = "شركة";
const COL_SITE_1 = "رقم الشاخص";
const COL_SITE_2 = "رقم الشاخص  2";
const COL_NOTES = "ملاحظات المراقب";

function normalize(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).trim();
}

function scoreFromValue(colName: string, raw: string | number | null): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  // Camera count column → presence (>=1 = 100, else 0)
  if (colName.includes("عدد")) {
    const n = typeof raw === "number" ? raw : parseFloat(String(raw));
    if (isNaN(n)) return null;
    return n >= 1 ? 100 : 0;
  }
  if (typeof raw === "number") {
    // 0..1 normalized
    if (raw <= 1) return Math.round(raw * 100);
    return Math.min(100, Math.round(raw));
  }
  const s = String(raw).trim();
  if (s.endsWith("%")) {
    const n = parseFloat(s.replace("%", ""));
    return isNaN(n) ? null : Math.round(n);
  }
  const lower = s;
  if (/(نعم|مطابق|مكتمل|تم|يوجد|متوفر|جاهز|صح|100)/.test(lower)) return 100;
  if (/(^لا|غير|لم|ناقص|خطأ|^0)/.test(lower)) return 0;
  const num = parseFloat(s);
  if (!isNaN(num)) return num <= 1 ? Math.round(num * 100) : Math.min(100, Math.round(num));
  return null;
}

function detectCompany(companyFull: string): "سنا" | "ركين" | "أخرى" {
  if (companyFull.includes("سنا")) return "سنا";
  if (companyFull.includes("ركين")) return "ركين";
  return "أخرى";
}

export function loadInspections(): { inspections: Inspection[]; checklistCols: string[] } {
  const headers: string[] = (inspectionsData as { headers: string[] }).headers;
  const rows: RawRow[] = (inspectionsData as { rows: RawRow[] }).rows;

  // Checklist columns = headers between assistant/site columns and notes (cols 7..34 in source)
  const reservedCols = new Set([
    COL_TIMESTAMP,
    COL_ASSISTANT,
    COL_SUPERVISOR_1,
    COL_SUPERVISOR_2,
    COL_COMPANY,
    COL_SITE_1,
    COL_SITE_2,
    COL_NOTES,
  ]);
  const checklistCols = headers.filter((h) => h && !reservedCols.has(h));

  const inspections: Inspection[] = rows.map((row, idx) => {
    const companyFull = normalize(row[COL_COMPANY]);
    const company = detectCompany(companyFull);
    const siteId =
      company === "ركين"
        ? normalize(row[COL_SITE_2]) || normalize(row[COL_SITE_1])
        : normalize(row[COL_SITE_1]) || normalize(row[COL_SITE_2]);

    const checklist = checklistCols.map((c) => ({
      name: c,
      score: scoreFromValue(c, row[c] as string | number | null),
      raw: row[c] as string | number | null,
    }));
    const validScores = checklist.filter((c) => c.score !== null) as {
      name: string;
      score: number;
    }[];
    const overall = validScores.length
      ? Math.round(validScores.reduce((s, c) => s + c.score, 0) / validScores.length)
      : 0;
    const missing = validScores
      .filter((c) => c.score < 100)
      .map((c) => ({ name: c.name, score: c.score }));

    const tsRaw = normalize(row[COL_TIMESTAMP]);
    const dt = tsRaw ? new Date(tsRaw) : null;

    return {
      id: `${siteId || "غير معرف"}-${idx}`,
      timestamp: tsRaw,
      timestampDate: dt && !isNaN(dt.getTime()) ? dt : null,
      assistant: normalize(row[COL_ASSISTANT]) || "غير مسجل",
      supervisor: normalize(row[COL_SUPERVISOR_1]) || normalize(row[COL_SUPERVISOR_2]) || "غير مسجل",
      company,
      companyFull: companyFull || "غير محدد",
      siteId: siteId || "غير معرف",
      notes: normalize(row[COL_NOTES]),
      overallScore: overall,
      missingItems: missing,
      checklist,
    };
  });

  // Sort newest first
  inspections.sort((a, b) => {
    const ta = a.timestampDate?.getTime() ?? 0;
    const tb = b.timestampDate?.getTime() ?? 0;
    return tb - ta;
  });

  return { inspections, checklistCols };
}

export interface SiteAggregate {
  siteId: string;
  company: "سنا" | "ركين" | "أخرى";
  companyFull: string;
  supervisor: string;
  inspections: Inspection[]; // chronological ascending
  firstScore: number;
  latestScore: number;
  improvement: number;
  avgScore: number;
  maxScore: number;
  minScore: number;
  visits: number;
  trend: "تحسن كبير" | "تحسن طفيف" | "ثابت" | "تراجع طفيف" | "تراجع كبير";
  trendIcon: string;
}

export function aggregateBySite(inspections: Inspection[]): SiteAggregate[] {
  const groups = new Map<string, Inspection[]>();
  for (const ins of inspections) {
    if (ins.siteId === "غير معرف") continue;
    const arr = groups.get(ins.siteId) ?? [];
    arr.push(ins);
    groups.set(ins.siteId, arr);
  }
  const result: SiteAggregate[] = [];
  for (const [siteId, arr] of groups) {
    const sorted = [...arr].sort((a, b) => {
      const ta = a.timestampDate?.getTime() ?? 0;
      const tb = b.timestampDate?.getTime() ?? 0;
      return ta - tb;
    });
    const scores = sorted.map((s) => s.overallScore);
    const first = scores[0];
    const latest = scores[scores.length - 1];
    const improvement = latest - first;
    const avg = Math.round((scores.reduce((s, n) => s + n, 0) / scores.length) * 10) / 10;
    const latestRow = sorted[sorted.length - 1];

    let trend: SiteAggregate["trend"];
    let trendIcon: string;
    if (improvement > 10) {
      trend = "تحسن كبير";
      trendIcon = "📈";
    } else if (improvement > 0) {
      trend = "تحسن طفيف";
      trendIcon = "🔼";
    } else if (improvement === 0) {
      trend = "ثابت";
      trendIcon = "➖";
    } else if (improvement > -10) {
      trend = "تراجع طفيف";
      trendIcon = "🔽";
    } else {
      trend = "تراجع كبير";
      trendIcon = "📉";
    }

    result.push({
      siteId,
      company: latestRow.company,
      companyFull: latestRow.companyFull,
      supervisor: latestRow.supervisor,
      inspections: sorted,
      firstScore: first,
      latestScore: latest,
      improvement,
      avgScore: avg,
      maxScore: Math.max(...scores),
      minScore: Math.min(...scores),
      visits: scores.length,
      trend,
      trendIcon,
    });
  }
  // Sort by latestScore desc
  result.sort((a, b) => b.latestScore - a.latestScore);
  return result;
}

// Keep latest inspection per site
export function latestPerSite(inspections: Inspection[]): Inspection[] {
  const seen = new Set<string>();
  const out: Inspection[] = [];
  for (const ins of inspections) {
    if (seen.has(ins.siteId)) continue;
    seen.add(ins.siteId);
    out.push(ins);
  }
  return out;
}
