import { useMemo, useState } from "react";
import { SiteAggregate } from "@/lib/inspections";
import { cn } from "@/lib/utils";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

interface Props {
  aggregates: SiteAggregate[];
}

const TREND_COLORS: Record<string, string> = {
  "تحسن كبير": "hsl(var(--success))",
  "تحسن طفيف": "hsl(var(--warning))",
  ثابت: "hsl(var(--muted-foreground))",
  "تراجع طفيف": "hsl(var(--warning))",
  "تراجع كبير": "hsl(var(--destructive))",
};

const COMPANY_COLORS: Record<string, string> = {
  سنا: "hsl(var(--sana))",
  ركين: "hsl(var(--rakeen))",
  أخرى: "hsl(var(--muted-foreground))",
};

const CHART_TEXT = "hsl(var(--foreground))";
const MUTED_TEXT = "hsl(var(--muted-foreground))";
const TOOLTIP_STYLE = {
  background: "#f8fafc",
  border: "1px solid #dbe2ea",
  borderRadius: 22,
  color: "#111827",
  boxShadow: "0 18px 40px rgba(15, 23, 42, 0.22)",
};

function lineColor(site: SiteAggregate, index: number) {
  if (site.company === "سنا") {
    return `hsl(0 72% ${44 + (index % 3) * 8}%)`;
  }

  if (site.company === "ركين") {
    return `hsl(25 45% ${38 + (index % 3) * 8}%)`;
  }

  return `hsl(39 92% ${46 + (index % 2) * 6}%)`;
}

export function SitesPerformanceSection({ aggregates }: Props) {
  const [companyFilter, setCompanyFilter] = useState<"all" | "سنا" | "ركين">("all");

  const filteredAggregates = useMemo(
    () =>
      companyFilter === "all"
        ? aggregates
        : aggregates.filter((aggregate) => aggregate.company === companyFilter),
    [aggregates, companyFilter]
  );

  const rankedSites = useMemo(
    () => [...filteredAggregates].sort((a, b) => a.latestScore - b.latestScore).slice(0, 5),
    [filteredAggregates]
  );

  const trendData = useMemo(() => {
    const counts = filteredAggregates.reduce<Record<string, number>>((acc, aggregate) => {
      acc[aggregate.trend] = (acc[aggregate.trend] ?? 0) + 1;
      return acc;
    }, {});

    return Object.entries(counts)
      .map(([name, value]) => ({
        name,
        value,
        color: TREND_COLORS[name] ?? "hsl(var(--primary))",
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredAggregates]);

  const timelineData = useMemo(() => {
    const data: Array<Record<string, number | string>> = [];
    const maxVisits = Math.max(...filteredAggregates.map((aggregate) => aggregate.visits), 1);

    for (let index = 1; index <= maxVisits; index += 1) {
      const point: Record<string, number | string> = { visit: `زيارة ${index}` };
      for (const aggregate of filteredAggregates.slice(0, 6)) {
        const inspection = aggregate.inspections[index - 1];
        if (inspection) {
          point[aggregate.siteId] = inspection.overallScore;
        }
      }
      data.push(point);
    }

    return data;
  }, [filteredAggregates]);

  if (aggregates.length === 0) {
    return (
      <div className="dashboard-chart-card text-center text-lg text-muted-foreground">
        لا توجد بيانات كافية لعرض أداء المواقع.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <FilterBar value={companyFilter} onChange={setCompanyFilter} />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.98fr]">
        <section className="dashboard-chart-card">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="text-right">
              <h2 className="dashboard-card-title">الأداء الحالي للمواقع</h2>
              <p className="mt-2 text-lg text-muted-foreground">مقارنة مرئية بين مواقع القطاع</p>
            </div>
          </div>

          <div className="h-[290px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={rankedSites}
                margin={{ top: 16, right: 12, left: 12, bottom: 10 }}
                barCategoryGap={26}
              >
                <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="0" />
                <XAxis dataKey="siteId" hide />
                <YAxis hide domain={[0, 100]} />
                <Tooltip
                  cursor={{ fill: "rgba(255,255,255,0.03)" }}
                  contentStyle={TOOLTIP_STYLE}
                  labelStyle={{ color: "#111827", fontWeight: 800 }}
                  itemStyle={{ color: "#111827", fontWeight: 700 }}
                  formatter={(value: number, _name, entry) => [
                    `${value}%`,
                    `الأداء الحالي - ${entry.payload.company}`,
                  ]}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.siteId ?? ""}
                />
                <Bar dataKey="latestScore" radius={[12, 12, 0, 0]} maxBarSize={72}>
                  {rankedSites.map((aggregate, index) => (
                    <Cell key={index} fill={COMPANY_COLORS[aggregate.company]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="dashboard-chart-card">
          <div className="mb-5 text-right">
            <h2 className="dashboard-card-title">توزيع المواقع حسب حالة التقدم</h2>
          </div>

          <div className="grid items-center gap-3 md:grid-cols-[250px_1fr]">
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={trendData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={104}
                    stroke="hsl(var(--card))"
                    strokeWidth={6}
                    paddingAngle={2}
                  >
                    {trendData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: "#111827", fontWeight: 800 }}
                    itemStyle={{ color: "#111827", fontWeight: 700 }}
                    formatter={(value: number) => [`${value}`, "عدد المواقع"]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-4 text-right">
              {trendData.map((entry) => {
                const percent = filteredAggregates.length
                  ? Math.round((entry.value / filteredAggregates.length) * 100)
                  : 0;

                return (
                  <div key={entry.name} className="flex items-center justify-end gap-3 text-2xl font-extrabold">
                    <span style={{ color: entry.color }}>{entry.name}</span>
                    <span style={{ color: entry.color }}>{percent}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      <section className="dashboard-chart-card">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-start">
          <div className="order-2 lg:order-1">
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={timelineData} margin={{ top: 12, right: 16, left: 8, bottom: 8 }}>
                  <CartesianGrid vertical={false} stroke="hsl(var(--border))" strokeDasharray="0" />
                  <XAxis dataKey="visit" tick={false} axisLine={false} tickLine={false} />
                  <YAxis hide domain={[0, 100]} />
                  <Tooltip
                    contentStyle={TOOLTIP_STYLE}
                    labelStyle={{ color: "#111827", fontWeight: 800 }}
                    itemStyle={{ color: "#111827", fontWeight: 700 }}
                  />
                  <Legend
                    wrapperStyle={{ fontSize: 14, paddingTop: 4 }}
                    formatter={(value) => <span style={{ color: CHART_TEXT }}>{value}</span>}
                  />
                  {filteredAggregates.slice(0, 6).map((aggregate, index) => (
                    <Line
                      key={aggregate.siteId}
                      type="monotone"
                      dataKey={aggregate.siteId}
                      stroke={lineColor(aggregate, index)}
                      strokeWidth={5}
                      dot={{ r: 0 }}
                      activeDot={{ r: 6, fill: lineColor(aggregate, index) }}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="order-1 text-right lg:order-2">
            <h2 className="dashboard-card-title">📈 تطور أداء المواقع عبر الزيارات</h2>
            <p className="mt-5 text-2xl text-foreground/90">
              تتبع بصري واضح لمسار الجاهزية بين زيارات المتابعة.
            </p>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              يتم عرض المواقع الأعلى نشاطاً فقط للحفاظ على قراءة نظيفة، مع إظهار أسماء المواقع داخل
              الـ Legend بألوان واضحة على الخلفية الداكنة.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}

function FilterBar({
  value,
  onChange,
}: {
  value: "all" | "سنا" | "ركين";
  onChange: (value: "all" | "سنا" | "ركين") => void;
}) {
  const filters: Array<{ value: "all" | "سنا" | "ركين"; label: string }> = [
    { value: "all", label: "الكل" },
    { value: "سنا", label: "سنا" },
    { value: "ركين", label: "ركين" },
  ];

  return (
    <section className="dashboard-panel px-6 py-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="order-2 text-right lg:order-1">
          <h2 className="dashboard-card-title text-[2.1rem]">فلترة الرسوم البيانية حسب الشركة</h2>
        </div>

        <div className="order-1 flex flex-wrap justify-end gap-5 lg:order-2">
          {filters.map((filter) => (
            <button
              key={filter.value}
              type="button"
              onClick={() => onChange(filter.value)}
              className={cn(
                "min-w-[120px] rounded-2xl border px-8 py-3 text-2xl font-extrabold transition",
                value === filter.value
                  ? filter.value === "ركين"
                    ? "border-[hsl(var(--rakeen))] bg-[hsl(var(--rakeen))/0.24] text-[hsl(var(--rakeen))]"
                    : filter.value === "سنا"
                    ? "border-[hsl(var(--sana))] bg-[hsl(var(--sana))/0.22] text-[hsl(var(--sana))]"
                    : "border-primary bg-primary/16 text-[hsl(212 100% 84%)]"
                  : "border-border bg-secondary/55 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {filter.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
