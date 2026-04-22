import { useEffect, useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { aggregateBySite, latestPerSite, loadInspections } from "@/lib/inspections";
import { OverviewSection } from "@/components/dashboard/OverviewSection";
import { SitesGridSection } from "@/components/dashboard/SitesGridSection";
import { SitesPerformanceSection } from "@/components/dashboard/SitesPerformanceSection";

const DASHBOARD_TITLE = "لمخيمات عرفة عام 1447 B2b2C لوحه جاهزيه قطاع المشاعر";
const DASHBOARD_DESCRIPTION =
  "لوحة متابعة حديثة لقطاع المشاعر B2b2C لمخيمات عرفة مع تقارير PDF ورسوم أداء واضحة.";

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function openPrintWindow(title: string, body: string) {
  const popup = window.open("", "_blank", "noopener,noreferrer,width=1200,height=900");
  if (!popup) return;

  popup.document.write(`<!doctype html>
<html lang="ar" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <style>
      body {
        margin: 0;
        padding: 32px;
        font-family: "Cairo", "Tajawal", system-ui, sans-serif;
        background: #fffdf7;
        color: #1f2937;
        direction: rtl;
      }
      h1, h2, h3 {
        margin: 0 0 12px;
        color: #6b2f1a;
      }
      .report-shell {
        max-width: 1120px;
        margin: 0 auto;
      }
      .report-header {
        border-bottom: 3px solid #b45309;
        padding-bottom: 18px;
        margin-bottom: 24px;
      }
      .muted {
        color: #6b7280;
        font-size: 14px;
      }
      .grid {
        display: grid;
        gap: 16px;
      }
      .grid-4 {
        grid-template-columns: repeat(4, minmax(0, 1fr));
      }
      .grid-2 {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .card {
        border: 1px solid #e5e7eb;
        border-radius: 18px;
        padding: 18px;
        background: #ffffff;
      }
      .metric {
        font-size: 30px;
        font-weight: 800;
        margin-top: 8px;
      }
      .table {
        width: 100%;
        border-collapse: collapse;
        margin-top: 16px;
      }
      .table th,
      .table td {
        border: 1px solid #e5e7eb;
        padding: 10px 12px;
        text-align: right;
        font-size: 14px;
      }
      .table th {
        background: #f9fafb;
      }
      .site-card {
        border: 1px solid #e5e7eb;
        border-radius: 18px;
        padding: 18px;
        margin-bottom: 16px;
        page-break-inside: avoid;
      }
      .site-card h3 {
        margin-bottom: 8px;
      }
      .tag {
        display: inline-block;
        border-radius: 999px;
        padding: 6px 10px;
        font-size: 12px;
        font-weight: 700;
        color: white;
      }
      .danger { background: #b91c1c; }
      .success { background: #047857; }
      .warning { background: #b45309; }
      .brown { background: #7c4a2f; }
      .red { background: #b91c1c; }
      ul {
        margin: 10px 0 0;
        padding: 0 18px 0 0;
      }
      li {
        margin-bottom: 6px;
      }
      @media print {
        body {
          padding: 12px;
        }
      }
      @media (max-width: 900px) {
        .grid-4,
        .grid-2 {
          grid-template-columns: 1fr;
        }
      }
    </style>
  </head>
  <body>
    <div class="report-shell">
      ${body}
    </div>
    <script>
      window.onload = function () {
        setTimeout(function () {
          window.print();
        }, 250);
      };
    </script>
  </body>
</html>`);
  popup.document.close();
}

const Index = () => {
  const { inspections } = useMemo(() => loadInspections(), []);
  const latest = useMemo(() => latestPerSite(inspections), [inspections]);
  const aggregates = useMemo(() => aggregateBySite(inspections), [inspections]);
  const latestBySite = useMemo(() => new Map(latest.map((item) => [item.siteId, item])), [latest]);
  const [tab, setTab] = useState("performance");

  useEffect(() => {
    document.title = DASHBOARD_TITLE;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", DASHBOARD_DESCRIPTION);
    document.querySelector('meta[property="og:title"]')?.setAttribute("content", DASHBOARD_TITLE);
    document
      .querySelector('meta[property="og:description"]')
      ?.setAttribute("content", DASHBOARD_DESCRIPTION);
  }, []);

  const reportTimestamp = useMemo(
    () =>
      new Intl.DateTimeFormat("ar-SA", {
        dateStyle: "full",
        timeStyle: "short",
      }).format(new Date()),
    []
  );

  const openSummaryPdf = () => {
    const overallAvg =
      latest.length > 0
        ? Math.round(latest.reduce((sum, site) => sum + site.overallScore, 0) / latest.length)
        : 0;
    const excellent = latest.filter((site) => site.overallScore >= 90);
    const attention = latest.filter((site) => site.overallScore < 60);
    const companyStats = ["سنا", "ركين"].map((company) => {
      const subset = latest.filter((site) => site.company === company);
      const average = subset.length
        ? Math.round(subset.reduce((sum, site) => sum + site.overallScore, 0) / subset.length)
        : 0;
      return {
        company,
        total: subset.length,
        average,
      };
    });

    openPrintWindow(
      `ملخص تقرير - ${DASHBOARD_TITLE}`,
      `
      <section class="report-header">
        <h1>${escapeHtml(DASHBOARD_TITLE)}</h1>
        <div class="muted">ملخص تنفيذي للتقرير • تم إنشاء الملف في ${escapeHtml(
          reportTimestamp
        )}</div>
      </section>

      <section class="grid grid-4">
        <div class="card">
          <div class="muted">إجمالي المواقع</div>
          <div class="metric">${latest.length}</div>
        </div>
        <div class="card">
          <div class="muted">إجمالي التقارير</div>
          <div class="metric">${inspections.length}</div>
        </div>
        <div class="card">
          <div class="muted">متوسط الجاهزية</div>
          <div class="metric">${overallAvg}%</div>
        </div>
        <div class="card">
          <div class="muted">مواقع متميزة</div>
          <div class="metric">${excellent.length}</div>
        </div>
      </section>

      <section style="margin-top: 24px;">
        <h2>مؤشرات الشركات</h2>
        <div class="grid grid-2">
          ${companyStats
            .map(
              (company) => `
                <div class="card">
                  <div class="muted">شركة ${escapeHtml(company.company)}</div>
                  <div class="metric">${company.average}%</div>
                  <div class="muted">عدد المواقع: ${company.total}</div>
                </div>
              `
            )
            .join("")}
        </div>
      </section>

      <section style="margin-top: 24px;">
        <h2>أبرز المواقع المتميزة</h2>
        <table class="table">
          <thead>
            <tr>
              <th>الموقع</th>
              <th>الشركة</th>
              <th>نسبة الجاهزية</th>
              <th>المراقب</th>
            </tr>
          </thead>
          <tbody>
            ${excellent
              .slice(0, 10)
              .map(
                (site) => `
                  <tr>
                    <td>${escapeHtml(site.siteId)}</td>
                    <td>${escapeHtml(site.companyFull)}</td>
                    <td>${site.overallScore}%</td>
                    <td>${escapeHtml(site.supervisor)}</td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </section>

      <section style="margin-top: 24px;">
        <h2>مواقع تحتاج متابعة</h2>
        <table class="table">
          <thead>
            <tr>
              <th>الموقع</th>
              <th>الشركة</th>
              <th>نسبة الجاهزية</th>
              <th>أبرز ملاحظة</th>
            </tr>
          </thead>
          <tbody>
            ${attention
              .slice(0, 10)
              .map((site) => {
                const note = site.notes?.trim() || "لا توجد ملاحظات مسجلة.";
                return `
                  <tr>
                    <td>${escapeHtml(site.siteId)}</td>
                    <td>${escapeHtml(site.companyFull)}</td>
                    <td>${site.overallScore}%</td>
                    <td>${escapeHtml(note)}</td>
                  </tr>
                `;
              })
              .join("")}
          </tbody>
        </table>
      </section>
      `
    );
  };

  const openDetailedPdf = () => {
    openPrintWindow(
      `التقرير التفصيلي - ${DASHBOARD_TITLE}`,
      `
      <section class="report-header">
        <h1>${escapeHtml(DASHBOARD_TITLE)}</h1>
        <div class="muted">تقرير تفصيلي حسب الموقع • تم إنشاء الملف في ${escapeHtml(
          reportTimestamp
        )}</div>
      </section>

      <section>
        <h2>ملخص سريع</h2>
        <table class="table">
          <thead>
            <tr>
              <th>الموقع</th>
              <th>الشركة</th>
              <th>الأداء الحالي</th>
              <th>أول تقييم</th>
              <th>التحسن</th>
              <th>عدد الزيارات</th>
              <th>حالة التقدم</th>
            </tr>
          </thead>
          <tbody>
            ${aggregates
              .map(
                (site) => `
                  <tr>
                    <td>${escapeHtml(site.siteId)}</td>
                    <td>${escapeHtml(site.companyFull)}</td>
                    <td>${site.latestScore}%</td>
                    <td>${site.firstScore}%</td>
                    <td>${site.improvement > 0 ? "+" : ""}${site.improvement}%</td>
                    <td>${site.visits}</td>
                    <td>${escapeHtml(`${site.trendIcon} ${site.trend}`)}</td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </section>

      <section style="margin-top: 24px;">
        <h2>تفاصيل كل موقع</h2>
        ${aggregates
          .map((site) => {
            const latestEntry = latestBySite.get(site.siteId);
            const note = latestEntry?.notes?.trim() || "لا توجد ملاحظات مسجلة.";
            const companyClass = site.company === "سنا" ? "red" : "brown";
            return `
              <article class="site-card">
                <h3>${escapeHtml(site.siteId)}</h3>
                <div class="muted">${escapeHtml(site.companyFull)} • ${escapeHtml(
                  latestEntry?.supervisor || site.supervisor
                )}</div>
                <div style="margin: 12px 0;">
                  <span class="tag ${companyClass}">الشركة: ${escapeHtml(site.company)}</span>
                  <span class="tag ${
                    site.latestScore >= 90
                      ? "success"
                      : site.latestScore >= 60
                      ? "warning"
                      : "danger"
                  }">الجاهزية الحالية: ${site.latestScore}%</span>
                </div>
                <ul>
                  <li>أول تقييم: ${site.firstScore}%</li>
                  <li>التحسن منذ البداية: ${site.improvement > 0 ? "+" : ""}${site.improvement}%</li>
                  <li>متوسط الأداء: ${site.avgScore}%</li>
                  <li>عدد الزيارات: ${site.visits}</li>
                  <li>حالة التقدم: ${escapeHtml(`${site.trendIcon} ${site.trend}`)}</li>
                  <li>ملاحظات آخر زيارة: ${escapeHtml(note)}</li>
                </ul>
              </article>
            `;
          })
          .join("")}
      </section>
      `
    );
  };

  return (
    <div className="min-h-screen bg-background text-foreground">
      <main className="mx-auto flex w-full max-w-[1560px] flex-col gap-8 px-4 py-7 md:px-8">
        <header className="dashboard-panel px-6 py-6 md:px-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="order-2 text-right lg:order-1">
              <h1 className="text-3xl font-extrabold leading-tight text-[hsl(var(--warning))] md:text-5xl">
                {DASHBOARD_TITLE}
              </h1>
              <p className="mt-3 text-base text-muted-foreground md:text-lg">
                عنوان ثابت اللون مع تقارير PDF ومؤشرات أداء واضحة لقطاع المشاعر
              </p>
            </div>

            <div className="order-1 flex flex-wrap gap-3 lg:order-2">
              <button
                type="button"
                onClick={openDetailedPdf}
                className="dashboard-action dashboard-action-primary"
              >
                التفصيلي PDF تنزيل
              </button>
              <button
                type="button"
                onClick={openSummaryPdf}
                className="dashboard-action dashboard-action-warning"
              >
                الملخص PDF تنزيل
              </button>
            </div>
          </div>
        </header>

        <Tabs value={tab} onValueChange={setTab} dir="rtl" className="space-y-8">
          <div className="dashboard-panel px-4 py-4 md:px-6">
            <TabsList className="grid h-auto w-full grid-cols-3 gap-4 bg-transparent p-0 text-foreground">
              <TabsTrigger
                value="overview"
                className="dashboard-tab-trigger"
              >
                التحليل العام
              </TabsTrigger>
              <TabsTrigger
                value="sites"
                className="dashboard-tab-trigger"
              >
                خريطة المواقع
              </TabsTrigger>
              <TabsTrigger
                value="performance"
                className="dashboard-tab-trigger"
              >
                أداء المواقع
              </TabsTrigger>
            </TabsList>
          </div>

          <div>
            <TabsContent value="overview" className="mt-0">
              <OverviewSection latest={latest} all={inspections} />
            </TabsContent>
            <TabsContent value="sites" className="mt-0">
              <SitesGridSection latest={latest} all={inspections} />
            </TabsContent>
            <TabsContent value="performance" className="mt-0">
              <SitesPerformanceSection aggregates={aggregates} />
            </TabsContent>
          </div>
        </Tabs>
      </main>
    </div>
  );
};

export default Index;
