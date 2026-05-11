"use client";

import { ClipboardCopy, Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { StatusBadge } from "@/components/status-badge";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { downloadDocx, weeklyReportToDocxParagraphs } from "@/lib/export-docx";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { LaunchEntity } from "@/lib/types";
import { formatDate, percent } from "@/lib/utils";

export function WeeklyOwnerReport() {
  const { entities, memos, departments, staffing, weeklyReports, budgetLines, launchNeeds, saveWeeklyReport, propertySettings, brandSettings } = useStore();
  const [copied, setCopied] = useState(false);
  const [savedNumber, setSavedNumber] = useState("");
  const now = new Date();
  const reportYear = now.getFullYear();
  const defaultStart = new Date(now);
  defaultStart.setDate(defaultStart.getDate() - 6);
  const [periodStart, setPeriodStart] = useState(defaultStart.toISOString().slice(0, 10));
  const [periodEnd, setPeriodEnd] = useState(now.toISOString().slice(0, 10));
  const [reportNumber, setReportNumber] = useState("");
  const [isReportNumberManual, setIsReportNumberManual] = useState(false);
  const [summaryOverride, setSummaryOverride] = useState("");
  const [reportStatus, setReportStatus] = useState("Черновик");
  const [reportType, setReportType] = useState("Еженедельный отчёт руководителя открытия");
  const [selectedMemoIds, setSelectedMemoIds] = useState<string[]>([]);
  const [selectedBudgetLineIds, setSelectedBudgetLineIds] = useState<string[]>([]);
  const [selectedLaunchNeedIds, setSelectedLaunchNeedIds] = useState<string[]>([]);
  const [memoSelectionInitialized, setMemoSelectionInitialized] = useState(false);
  const suggestedReportNumber = useMemo(() => getNextWeeklyReportNumber(reportYear, weeklyReports), [reportYear, weeklyReports]);
  const visibleReportNumber = reportNumber || suggestedReportNumber;
  const active = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const criticalBlockers = active.filter((item) => item.type === "blocker" && getLaunchItemFlags(item).isCritical);
  const criticalRisks = active.filter((item) => item.type === "risk" && getLaunchItemFlags(item).isCritical);
  const ownerDecisions = active.filter((item) => getLaunchItemFlags(item).needsOwnerAttention);
  const budgetChanges = active.filter((item) => item.type === "budget-change");
  const memoItems = memos.filter((memo) => memo.status !== "Закрыта");
  const attachedMemoItems = memoItems.filter((memo) => selectedMemoIds.includes(memo.id));
  const nextWeekRequired = [...ownerDecisions, ...criticalBlockers, ...criticalRisks]
    .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, 8);
  const mainIssues = [...criticalBlockers, ...criticalRisks, ...ownerDecisions, ...budgetChanges]
    .filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index)
    .slice(0, 10);
  const openingDateRisks = active
    .filter((item) => item.openingDateImpact.trim().length > 0)
    .filter((item) => getLaunchItemFlags(item).isCritical || getLaunchItemFlags(item).isOverdue || getLaunchItemFlags(item).needsOwnerAttention)
    .slice(0, 10);

  const launchReadiness = Math.round(departments.reduce((sum, item) => sum + item.readiness, 0) / Math.max(departments.length, 1));
  const staffingReadiness = Math.round(staffing.reduce((sum, item) => sum + (item.trained / item.planned) * 100, 0) / Math.max(staffing.length, 1));

  useEffect(() => {
    if (!isReportNumberManual) {
      setReportNumber(suggestedReportNumber);
    }
  }, [isReportNumberManual, suggestedReportNumber]);

  useEffect(() => {
    if (!memoSelectionInitialized && memoItems.length) {
      setSelectedMemoIds(memoItems.map((memo) => memo.id));
      setMemoSelectionInitialized(true);
    }
  }, [memoItems, memoSelectionInitialized]);

  const reportText = useMemo(() => {
    const lines = [
      "Еженедельный отчёт заказчику / собственнику",
      `Объект: ${propertySettings.name}`,
      `Тип отчёта: ${reportType}`,
      `Период: ${formatDate(periodStart)} — ${formatDate(periodEnd)}`,
      `Номер отчёта: ${visibleReportNumber}`,
      `Статус: ${reportStatus}`,
      brandSettings.documentSignature,
      "",
      "1. Краткий управленческий вывод UPRO GROUP",
      summaryOverride || buildExecutiveSummary(launchReadiness, criticalBlockers.length, criticalRisks.length, ownerDecisions.length),
      "",
      "2. Главные вопросы недели",
      ...formatItems(mainIssues),
      "",
      "3. Решения заказчика / собственника",
      ...formatItems(ownerDecisions),
      "",
      "4. Риски даты открытия",
      ...formatOpeningDateItems(openingDateRisks),
      "",
      "5. Бюджетные изменения",
      ...formatItems(budgetChanges),
      "",
      "6. Приложения",
      ...(attachedMemoItems.length
        ? attachedMemoItems.map((memo) => `- ${memo.memoNumber}: ${memo.title}. Статус: ${memo.status}.`)
        : ["- Служебные записки к отчёту не выбраны."]),
      "",
      "7. Что требуется решить до следующей недели",
      ...formatItems(nextWeekRequired),
      "",
      brandSettings.documentSignature
    ];

    return lines.join("\n");
  }, [attachedMemoItems, brandSettings.documentSignature, budgetChanges, criticalBlockers.length, criticalRisks.length, launchReadiness, mainIssues, nextWeekRequired, openingDateRisks, ownerDecisions, periodEnd, periodStart, propertySettings.name, reportStatus, reportType, summaryOverride, visibleReportNumber]);

  const copyReport = async () => {
    await navigator.clipboard.writeText(reportText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const saveReport = () => {
    const summary = summaryOverride || buildExecutiveSummary(launchReadiness, criticalBlockers.length, criticalRisks.length, ownerDecisions.length);
    const report = saveWeeklyReport({
      periodStart,
      periodEnd,
      versionLabel: "v1",
      generatedBy: "UPRO GROUP",
      reportNumber: visibleReportNumber,
      memoIds: selectedMemoIds,
      budgetLineIds: selectedBudgetLineIds,
      launchNeedIds: selectedLaunchNeedIds,
      decisionIds: ownerDecisions.map((item) => item.id),
      reportType,
      title: reportType,
      summary,
      body: reportText,
      status: reportStatus
    });
    setSavedNumber(report.reportNumber);
    setReportNumber(report.reportNumber);
    setIsReportNumberManual(true);
  };

  const toggleMemo = (memoId: string) => {
    setMemoSelectionInitialized(true);
    setSelectedMemoIds((current) =>
      current.includes(memoId) ? current.filter((id) => id !== memoId) : [...current, memoId]
    );
  };

  return (
    <>
      <PageHeader
        title="Еженедельный отчёт заказчику / собственнику"
        description="Сжатый управленческий отчёт по готовности запуска, критическим вопросам и решениям до следующей недели."
        actions={
          <>
            <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx("Еженедельный-отчёт-заказчику.docx", weeklyReportToDocxParagraphs(reportText, { property: propertySettings, brand: brandSettings }))}>
              <Download aria-hidden="true" />
              Скачать DOCX
            </Button>
            <Button variant="secondary" onClick={saveReport}>
              {savedNumber ? `Сохранён ${savedNumber}` : "Сохранить отчёт"}
            </Button>
            <Button onClick={copyReport}>
              <ClipboardCopy aria-hidden="true" />
              {copied ? "Текст скопирован" : "Скопировать отчёт"}
            </Button>
          </>
        }
      />
      <OwnerPackageSectionTabs />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-5">
          <Card className="p-5">
            <h3 className="text-xl font-semibold">Параметры сохранения отчёта</h3>
            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <Field label="Период с">
                <input className={inputClass} type="date" value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} />
              </Field>
              <Field label="Период по">
                <input className={inputClass} type="date" value={periodEnd} onChange={(event) => setPeriodEnd(event.target.value)} />
              </Field>
              <Field label="Номер отчёта">
                <input
                  className={inputClass}
                  value={visibleReportNumber}
                  onChange={(event) => {
                    setIsReportNumberManual(true);
                    setReportNumber(event.target.value);
                  }}
                />
              </Field>
              <Field label="Статус">
                <select className={inputClass} value={reportStatus} onChange={(event) => setReportStatus(event.target.value)}>
                  <option>Черновик</option>
                  <option>Направлен</option>
                  <option>Закрыт</option>
                </select>
              </Field>
              <Field label="Тип отчёта">
                <select className={inputClass} value={reportType} onChange={(event) => setReportType(event.target.value)}>
                  <option>Еженедельный отчёт руководителя открытия</option>
                  <option>Отчёт заказчику</option>
                  <option>Бюджетный отчёт</option>
                  <option>Отчёт по потребности запуска</option>
                </select>
              </Field>
            </div>
            <div className="mt-4">
              <Field label="Краткий вывод UPRO GROUP">
                <textarea
                  className={textareaClass}
                  value={summaryOverride}
                  onChange={(event) => setSummaryOverride(event.target.value)}
                  placeholder={buildExecutiveSummary(launchReadiness, criticalBlockers.length, criticalRisks.length, ownerDecisions.length)}
                />
              </Field>
            </div>
          </Card>

          <ReportSection title="Краткий вывод UPRO GROUP">
            <p className="text-sm leading-6 text-muted">{summaryOverride || buildExecutiveSummary(launchReadiness, criticalBlockers.length, criticalRisks.length, ownerDecisions.length)}</p>
          </ReportSection>

          <ReportSection title="Критические блокеры">
            <ItemList items={criticalBlockers} />
          </ReportSection>

          <ReportSection title="Критические риски">
            <ItemList items={criticalRisks} />
          </ReportSection>

          <ReportSection title="Решения заказчика">
            <ItemList items={ownerDecisions} />
          </ReportSection>

          <ReportSection title="Изменения бюджета">
            <ItemList items={budgetChanges} />
          </ReportSection>

          <ReportSection title="Служебные записки">
            {memoItems.length ? (
              <div className="grid gap-3">
                {memoItems.map((memo) => (
                  <div key={memo.id} className="rounded-md border border-border p-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={memo.status === "Направлена" ? "success" : "warning"}>{memo.status}</Badge>
                      <Badge>{memo.type}</Badge>
                    </div>
                    <p className="mt-2 text-sm font-medium">{memo.title}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Активных служебных записок нет.</p>
            )}
          </ReportSection>

          <ReportSection title="Бюджетные строки к отчёту">
            <Checklist
              items={budgetLines.slice(0, 12).map((line) => ({ id: line.id, label: `${line.itemName} · ${line.amountWithTax.toLocaleString("ru-RU")} ₽ · ${line.status}` }))}
              selected={selectedBudgetLineIds}
              onToggle={(id) => setSelectedBudgetLineIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
              empty="Бюджетных строк нет."
            />
          </ReportSection>

          <ReportSection title="Потребности запуска к отчёту">
            <Checklist
              items={launchNeeds.slice(0, 12).map((need) => ({ id: need.id, label: `${need.needItem} · ${(need.remainingNeedAmount || need.totalAmount).toLocaleString("ru-RU")} ₽ · ${need.status}` }))}
              selected={selectedLaunchNeedIds}
              onToggle={(id) => setSelectedLaunchNeedIds((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id])}
              empty="Потребностей запуска нет."
            />
          </ReportSection>

          <ReportSection title="Приложения к отчёту">
            {memoItems.length ? (
              <div className="grid gap-3">
                {memoItems.map((memo) => (
                  <label key={memo.id} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
                    <input
                      className="mt-1"
                      type="checkbox"
                      checked={selectedMemoIds.includes(memo.id)}
                      onChange={() => toggleMemo(memo.id)}
                    />
                    <span>
                      <span className="flex flex-wrap gap-2">
                        <Badge>{memo.memoNumber}</Badge>
                        <Badge tone={memo.status === "Направлена" ? "success" : "warning"}>{memo.status}</Badge>
                      </span>
                      <span className="mt-2 block font-medium">{memo.title}</span>
                    </span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted">Нет служебных записок для приложения к отчёту.</p>
            )}
          </ReportSection>

          <ReportSection title="Что требуется решить до следующей недели">
            <ItemList items={nextWeekRequired} />
          </ReportSection>
        </div>

        <aside className="flex flex-col gap-5">
          <Card className="p-5">
            <h3 className="text-lg font-semibold">Готовность к открытию</h3>
            <p className="mt-3 text-4xl font-semibold">{percent(launchReadiness)}</p>
            <p className="mt-2 text-sm text-muted">Средняя готовность служб объекта.</p>
          </Card>

          <Card className="p-5">
            <h3 className="text-lg font-semibold">Готовность персонала</h3>
            <p className="mt-3 text-4xl font-semibold">{percent(staffingReadiness)}</p>
            <div className="mt-4 grid gap-3">
              {staffing.map((item) => (
                <div key={item.id} className="border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <p className="text-sm font-medium">{item.department}</p>
                  <p className="text-sm text-muted">Нанято {item.hired}/{item.planned}, обучено {item.trained}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5">
            <h3 className="text-lg font-semibold">Готовность служб</h3>
            <div className="mt-4 grid gap-3">
              {departments.map((item) => (
                <div key={item.id} className="grid gap-2 border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">{item.name}</p>
                    <StatusBadge status={item.status} />
                  </div>
                  <div className="h-2 rounded-full bg-surface-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${item.readiness}%` }} />
                  </div>
                  <p className="text-xs text-muted">{item.readiness}% · блокеров {item.blockerCount}</p>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}

function ReportSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5">
      <h3 className="text-xl font-semibold">{title}</h3>
      <div className="mt-4">{children}</div>
    </Card>
  );
}

function ItemList({ items }: { items: LaunchEntity[] }) {
  if (!items.length) {
    return <p className="text-sm text-muted">Нет вопросов в этом блоке.</p>;
  }

  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <div key={item.id} className="rounded-md border border-border p-3">
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={item.status} />
            <Badge tone={item.riskLevel === "Критический" ? "danger" : "neutral"}>{item.riskLevel}</Badge>
            <Badge>срок {formatDate(item.dueDate)}</Badge>
          </div>
          <p className="mt-2 font-medium">{item.title}</p>
          <p className="mt-1 text-sm leading-6 text-muted">{item.ownerRequest}</p>
        </div>
      ))}
    </div>
  );
}

function Checklist({
  items,
  selected,
  onToggle,
  empty
}: {
  items: Array<{ id: string; label: string }>;
  selected: string[];
  onToggle: (id: string) => void;
  empty: string;
}) {
  if (!items.length) {
    return <p className="text-sm text-muted">{empty}</p>;
  }

  return (
    <div className="grid gap-2">
      {items.map((item) => (
        <label key={item.id} className="flex items-start gap-3 rounded-md border border-border p-3 text-sm">
          <input className="mt-1" type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggle(item.id)} />
          <span>{item.label}</span>
        </label>
      ))}
    </div>
  );
}

function buildExecutiveSummary(readiness: number, blockers: number, risks: number, decisions: number) {
  return `UPRO GROUP фиксирует готовность запуска на уровне ${readiness}%. На контроле ${blockers} критических блокеров, ${risks} критических рисков и ${decisions} вопросов, требующих решения заказчика / собственника. Для сохранения плановой даты открытия просим подтвердить решения по приоритетным вопросам, зафиксировать бюджетные изменения и согласовать приложения к отчёту.`;
}

function formatItems(items: LaunchEntity[]) {
  if (!items.length) {
    return ["- Нет вопросов в этом блоке."];
  }

  return items.map((item) => `- ${item.title}. Статус: ${item.status}. Срок: ${formatDate(item.dueDate)}. Требуется: ${item.ownerActionRequired || item.ownerRequest || "подтвердить управленческое решение"}.`);
}

function formatOpeningDateItems(items: LaunchEntity[]) {
  if (!items.length) {
    return ["- Вопросы, влияющие на дату открытия, отсутствуют в активном контуре отчёта."];
  }

  return items.map((item) => `- ${item.title}. Влияние: ${item.openingDateImpact}. Срок: ${formatDate(item.dueDate)}.`);
}

function getNextWeeklyReportNumber(year: number, reports: { reportNumber: string }[]) {
  const max = reports
    .map((report) => report.reportNumber)
    .filter((reportNumber) => reportNumber.startsWith(`ЕО-${year}-`))
    .map((reportNumber) => Number(reportNumber.split("-").at(-1)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);

  return `ЕО-${year}-${String(max + 1).padStart(3, "0")}`;
}
