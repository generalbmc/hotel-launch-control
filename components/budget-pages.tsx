"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Download, FileText, ListPlus, Plus, Save, Send, Trash2, XCircle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ClientActions } from "@/components/client-actions";
import { ClientStatusBlock } from "@/components/client-status-block";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { BudgetSectionTabs, OwnerPackageSectionTabs, SettingsSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, EntityActionsMenu, Field, inputClass, textareaClass } from "@/components/ui";
import { exportBudgetLinesXlsx, exportBudgetModelXlsx } from "@/lib/budget-export";
import {
  budgetOwnerDecisionTopics,
  calculateBudgetKpis,
  calculateCashGap,
  calculateManagementFee,
  enrichBudgetLinesWithAccounts,
  getAllBudgetLines,
  groupSum,
  money,
  operationalCategories,
  preopeningCategories
} from "@/lib/budget";
import { budgetLineToDocxParagraphs, budgetPackageToDocxParagraphs, downloadDocx } from "@/lib/export-docx";
import { calculateLaunchNeedKpis } from "@/lib/launch-needs";
import { BUDGET_STATUSES, BUDGET_TYPES, PAYMENT_OWNERS, type BudgetAccount, type BudgetAssumption, type BudgetLine, type BudgetScenario, type BudgetVersion, type LaunchNeed, type NewBudgetLineInput, type NewBudgetScenarioInput, type NewBudgetVersionInput } from "@/lib/types";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

const monthLabels: Record<string, string> = {
  "2026-05-01": "май",
  "2026-06-01": "июнь",
  "2026-07-01": "июль",
  "2026-08-01": "август",
  "2026-09-01": "сентябрь",
  "2026-10-01": "октябрь",
  "2026-11-01": "ноябрь",
  "2026-12-01": "декабрь"
};

const operationalMonths = ["2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"];

const emptyScenario: NewBudgetScenarioInput = {
  name: "",
  description: "",
  openingDate: "2026-07-01",
  seasonalityModel: "",
  managementFeeModel: "",
  winterMode: "",
  status: "Черновик"
};

const emptyLine: NewBudgetLineInput = {
  scenarioId: null,
  budgetAccountId: null,
  budgetVersionId: null,
  sourceType: "manual",
  sourceId: null,
  periodMonth: "2026-06-01",
  budgetType: "Бюджет запуска",
  departmentName: "",
  outletName: "",
  category: "Прочие расходы запуска",
  itemName: "",
  amountWithoutTax: 0,
  taxAmount: 0,
  amountWithTax: 0,
  paymentOwner: "Не определено",
  status: "Черновик",
  ownerDecisionRequired: false,
  comment: ""
};

export function BudgetOverviewPage() {
  const { budgetLines, staffPlanPositions, outlets, launchNeeds } = useStore();
  const lines = useBudgetLines();
  const kpis = calculateBudgetKpis(lines);
  const cashGap = calculateCashGap(lines, launchNeeds);
  const launchNeedKpis = calculateLaunchNeedKpis(launchNeeds);
  const ownerDecisionRows = [
    ...launchNeeds.filter((item) => needsOwnerBudgetDecision(item.paymentOwner, item.status, item.ownerDecisionRequired)),
    ...lines.filter((item) => needsOwnerBudgetDecision(item.paymentOwner, item.status, item.ownerDecisionRequired))
  ];
  const workingCards = [
    {
      href: "/budget/launch-summary",
      title: "Свод бюджета запуска",
      description: "Потребность запуска, оплаты, остаток, cash gap и решения заказчика / собственника.",
      value: money(launchNeedKpis.remaining)
    },
    {
      href: "/budget/preopening",
      title: "Бюджет запуска",
      description: "Pre-opening май-июнь, ФОТ до открытия и обязательные расходы.",
      value: money(kpis.preopeningTotal)
    },
    {
      href: "/budget/cash-gap",
      title: "Cash gap",
      description: "Сколько требуется профинансировать заказчику / собственнику или по строкам без источника оплаты.",
      value: money(cashGap.total)
    },
    {
      href: "/launch-needs",
      title: "Потребность запуска",
      description: "Нормализованные позиции из Excel: закупки, техника, ФОТ, полиграфия и службы.",
      value: `${launchNeeds.length} поз.`
    },
    {
      href: "/budget/owner-decisions",
      title: "Решения заказчика",
      description: "Бюджетные вопросы, которые требуют согласования заказчика.",
      value: ownerDecisionRows.length
    }
  ];

  return (
    <>
      <PageHeader
        title="Бюджет"
        description="Рабочий бюджетный контур штаба запуска: потребность, cash gap, бюджет запуска и решения заказчика / собственника."
        actions={
          <>
            <Link href="/budget/launch-summary" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              Свод бюджета запуска
            </Link>
            <Link href="/budget/cash-gap" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              Cash gap
            </Link>
            <Link href="/budget/export-model" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              Экспорт в финмодель
            </Link>
            <ExportButton lines={lines} />
          </>
        }
      />
      <BudgetSectionTabs />
      <BudgetKpis kpis={kpis} />

      <div className="mt-5 grid gap-4 lg:grid-cols-5">
        {workingCards.map((card) => (
          <Link key={card.href} href={card.href}>
            <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <p className="text-xs uppercase text-muted">{card.title}</p>
              <p className="mt-2 text-2xl font-semibold">{card.value}</p>
              <p className="mt-3 text-sm leading-6 text-muted">{card.description}</p>
            </Card>
          </Link>
        ))}
      </div>

      <Card className="mt-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Что нужно решить по бюджету</h3>
            <p className="mt-1 text-sm text-muted">Приоритет: закрыть источник оплаты, согласование сумм и критичные позиции запуска.</p>
          </div>
          <Link href="/budget/owner-decisions" className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
            Открыть решения
          </Link>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {[
            ["Общая потребность запуска", launchNeedKpis.totalNeed],
            ["Остаток потребности", launchNeedKpis.remaining],
            ["Cash gap", cashGap.total],
            ["На согласовании", launchNeedKpis.pending + kpis.pendingLines],
            ["Без источника оплаты", launchNeedKpis.undefinedPayment + kpis.undefinedPayment]
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border p-3">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-1 text-xl font-semibold">{typeof value === "number" && !["На согласовании", "Без источника оплаты"].includes(label as string) ? money(value) : value}</p>
            </div>
          ))}
        </div>
      </Card>

      <div className="mt-6 grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
        {[
          ["/budget/launch-summary", "Свод бюджета запуска", "Управленческий экран по потребности, оплатам, остатку, cash gap и решениям заказчика / собственника."],
          ["/budget/preopening", "Бюджет запуска", "Pre-opening май–июнь, ФОТ до открытия и стартовые расходы."],
          ["/budget/operational", "Операционный бюджет", "Июль–декабрь: ФОТ, договоры, коммунальные и расходы служб."],
          ["/budget/lines", "Бюджетные строки", `${lines.length} строк, включая ${budgetLines.length} ручных и ${staffPlanPositions.length} позиций ФОТ.`],
          ["/budget/cash-gap", "Cash gap", `Потребность в финансировании: ${money(cashGap.total)}.`],
          ["/budget/owner-decisions", "Решения заказчика по бюджету", `${ownerDecisionRows.length} вопросов требуют управленческого решения.`],
          ["/budget/export-model", "Экспорт в финмодель", "XLSX в структуре, которую можно перенести в Google Sheets / финмодель."],
          ["/budget/settings", "Настройки бюджета", "Технические настройки: статьи, версии, сценарии, плата УК и зимний режим."],
          ["/staff-plan", "План персонала", `${outlets.length} аутлетов и автоматическая раскладка ФОТ по месяцам.`]
        ].map(([href, title, description]) => (
          <Link key={href} href={href}>
            <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}

export function BudgetSettingsPage() {
  const settingsLinks = [
    ["/budget/chart-of-accounts", "Настройка статей бюджета", "Соответствие бюджетных строк приложения строкам финмодели."],
    ["/budget/versions", "Версии бюджета", "Рабочие, согласованные и архивные версии бюджета."],
    ["/budget/scenarios", "Сценарии бюджета", "Base, Conservative, Aggressive, Stress, зима и сезонный режим."],
    ["/budget/management-fee", "Плата УК", "Методика расчёта платы управляющей компании."],
    ["/budget/winter-mode", "Зимний режим", "Сценарии зимней эксплуатации объекта."]
  ];

  return (
    <>
      <PageHeader
        title="Настройки бюджета"
        description="Технические и методические настройки бюджетного контура. Рабочие управленческие экраны находятся в разделе “Бюджет”."
      />
      <SettingsSectionTabs />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {settingsLinks.map(([href, title, description]) => (
          <Link key={href} href={href}>
            <Card className="h-full p-4 transition hover:-translate-y-0.5 hover:shadow-md">
              <h3 className="text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{description}</p>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}

export function BudgetLaunchSummaryPage() {
  const { budgetLines, staffPlanPositions, outlets, launchNeeds } = useStore();
  const lines = getAllBudgetLines(budgetLines, staffPlanPositions, outlets);
  const kpis = calculateLaunchNeedKpis(launchNeeds);
  const cashGap = calculateCashGap(lines, launchNeeds);
  const monthRows = buildLaunchNeedMonthRows(launchNeeds, cashGap.byMonth);
  const departmentRows = buildLaunchNeedDepartmentRows(launchNeeds);
  const ownerRows = [
    ...launchNeeds
      .filter((item) => needsOwnerBudgetDecision(item.paymentOwner, item.status, item.ownerDecisionRequired))
      .map((item) => ({
        id: item.id,
        href: `/launch-needs/${item.id}`,
        item: item.needItem,
        department: item.departmentName || "Не указана",
        amount: item.remainingNeedAmount || item.totalAmount,
        month: item.periodMonth,
        reason: item.paymentOwner === "Не определено" ? "Не определён источник оплаты" : item.ownerDecisionRequired ? "Требуется решение заказчика / собственника" : "На согласовании"
      })),
    ...lines
      .filter((item) => needsOwnerBudgetDecision(item.paymentOwner, item.status, item.ownerDecisionRequired))
      .map((item) => ({
        id: item.id,
        href: `/budget/lines/${item.id}`,
        item: item.itemName,
        department: item.departmentName || item.category,
        amount: item.amountWithTax,
        month: item.periodMonth,
        reason: item.paymentOwner === "Не определено" ? "Не определён источник оплаты" : item.ownerDecisionRequired ? "Требуется решение заказчика / собственника" : "На согласовании"
      }))
  ];

  return (
    <>
      <PageHeader
        title="Свод бюджета запуска"
        description="Управленческая сводка по потребности запуска, оплатам, остатку, cash gap и решениям заказчика / собственника."
        actions={
          <>
            <Link href="/launch-needs" className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              Потребность запуска
            </Link>
            <Link href="/budget/cash-gap" className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              Cash gap
            </Link>
          </>
        }
      />
      <BudgetSectionTabs />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Общая потребность запуска", money(kpis.totalNeed)],
          ["Уже оплачено", money(kpis.paid)],
          ["Остаток потребности", money(kpis.remaining)],
          ["Критично к открытию", kpis.critical],
          ["Можно перенести", kpis.deferred],
          ["Без источника оплаты", kpis.undefinedPayment],
          ["На согласовании", kpis.pending],
          ["Cash gap", money(cashGap.total)]
        ].map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-border p-4">
          <h3 className="text-lg font-semibold">По месяцам</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Месяц</th>
                <th className="px-4 py-3">Общая потребность</th>
                <th className="px-4 py-3">Оплачено</th>
                <th className="px-4 py-3">Остаток</th>
                <th className="px-4 py-3">Cash gap</th>
                <th className="px-4 py-3">Критично к открытию</th>
              </tr>
            </thead>
            <tbody>
              {monthRows.map((row) => (
                <tr key={row.month} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{formatBudgetMonth(row.month)}</td>
                  <td className="px-4 py-3">{money(row.total)}</td>
                  <td className="px-4 py-3">{money(row.paid)}</td>
                  <td className="px-4 py-3 font-semibold">{money(row.remaining)}</td>
                  <td className="px-4 py-3 font-semibold">{money(row.cashGap)}</td>
                  <td className="px-4 py-3">{row.critical}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-border p-4">
          <h3 className="text-lg font-semibold">По службам</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Служба</th>
                <th className="px-4 py-3">Общая потребность</th>
                <th className="px-4 py-3">Оплачено</th>
                <th className="px-4 py-3">Остаток</th>
                <th className="px-4 py-3">Критично к открытию</th>
                <th className="px-4 py-3">Можно перенести</th>
                <th className="px-4 py-3">Без источника оплаты</th>
              </tr>
            </thead>
            <tbody>
              {departmentRows.map((row) => (
                <tr key={row.department} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{row.department}</td>
                  <td className="px-4 py-3">{money(row.total)}</td>
                  <td className="px-4 py-3">{money(row.paid)}</td>
                  <td className="px-4 py-3 font-semibold">{money(row.remaining)}</td>
                  <td className="px-4 py-3">{row.critical}</td>
                  <td className="px-4 py-3">{row.deferred}</td>
                  <td className="px-4 py-3">{row.undefinedPayment}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card className="mt-5 overflow-hidden">
        <div className="border-b border-border p-4">
          <h3 className="text-lg font-semibold">Что требуется от заказчика / собственника</h3>
          <p className="mt-1 text-sm text-muted">Позиции с оплатой заказчика / собственника, неопределённым источником оплаты, согласованием или признаком решения заказчика / собственника.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Позиция</th>
                <th className="px-4 py-3">Служба</th>
                <th className="px-4 py-3">Сумма</th>
                <th className="px-4 py-3">Месяц</th>
                <th className="px-4 py-3">Причина</th>
                <th className="px-4 py-3">Действие</th>
              </tr>
            </thead>
            <tbody>
              {ownerRows.length ? ownerRows.map((row) => (
                <tr key={`${row.href}-${row.id}`} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{row.item}</td>
                  <td className="px-4 py-3">{row.department}</td>
                  <td className="px-4 py-3 font-semibold">{money(row.amount)}</td>
                  <td className="px-4 py-3">{formatBudgetMonth(row.month)}</td>
                  <td className="px-4 py-3 text-muted">{row.reason}</td>
                  <td className="px-4 py-3">
                    <Link href={row.href} className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                      Открыть
                    </Link>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-muted">Вопросов для заказчика / собственника по бюджету сейчас нет.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function needsOwnerBudgetDecision(paymentOwner: string | null | undefined, status: string, ownerDecisionRequired: boolean) {
  return (
    paymentOwner === "Собственник" ||
    paymentOwner === "Не определено" ||
    status === "На согласовании" ||
    ownerDecisionRequired
  );
}

function buildLaunchNeedMonthRows(needs: LaunchNeed[], cashGapRows: Array<{ month: string; amount: number }>) {
  const active = needs.filter((item) => !["Отклонено", "Отложено"].includes(item.status));
  const months = new Set([
    ...active.map((item) => item.periodMonth || "Без месяца"),
    ...cashGapRows.map((item) => item.month)
  ]);

  return [...months].toSorted().map((month) => {
    const monthNeeds = active.filter((item) => (item.periodMonth || "Без месяца") === month);
    return {
      month,
      total: monthNeeds.reduce((total, item) => total + item.totalAmount, 0),
      paid: monthNeeds.reduce((total, item) => total + item.paidAmount, 0),
      remaining: monthNeeds.reduce((total, item) => total + item.remainingNeedAmount, 0),
      cashGap: cashGapRows.find((item) => item.month === month)?.amount ?? 0,
      critical: monthNeeds.filter((item) => item.criticalForOpening).length
    };
  });
}

function buildLaunchNeedDepartmentRows(needs: LaunchNeed[]) {
  const active = needs.filter((item) => !["Отклонено", "Отложено"].includes(item.status));
  const departments = new Set(active.map((item) => item.departmentName || "Не указана"));

  return [...departments].toSorted().map((department) => {
    const departmentNeeds = active.filter((item) => (item.departmentName || "Не указана") === department);
    return {
      department,
      total: departmentNeeds.reduce((total, item) => total + item.totalAmount, 0),
      paid: departmentNeeds.reduce((total, item) => total + item.paidAmount, 0),
      remaining: departmentNeeds.reduce((total, item) => total + item.remainingNeedAmount, 0),
      critical: departmentNeeds.filter((item) => item.criticalForOpening).length,
      deferred: departmentNeeds.filter((item) => item.canBeDeferred).length,
      undefinedPayment: departmentNeeds.filter((item) => item.paymentOwner === "Не определено").length
    };
  });
}

function formatBudgetMonth(value: string | null | undefined) {
  if (!value) {
    return "Не указан";
  }
  if (value === "Без месяца") {
    return value;
  }
  return new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(new Date(value));
}

export function BudgetPreopeningPage() {
  const lines = useBudgetLines().filter((line) => line.budgetType === "Бюджет запуска");
  const months = ["2026-05-01", "2026-06-01"];

  return (
    <>
      <PageHeader title="Бюджет запуска" description="Pre-opening расходы мая и июня: ФОТ, обучение, форма, IT и прочие обязательные расходы запуска." actions={<ExportButton lines={useBudgetLines()} />} />
      <BudgetSectionTabs />
      <BudgetMatrix
        categories={preopeningCategories}
        months={months}
        lines={lines}
        totalTitle="Итого бюджет запуска"
      />
    </>
  );
}

export function BudgetOperationalPage() {
  const lines = useBudgetLines().filter((line) => line.budgetType === "Операционный бюджет");

  return (
    <>
      <PageHeader title="Операционный бюджет" description="Операционный бюджет июля-декабря по ключевым категориям запуска отеля." actions={<ExportButton lines={useBudgetLines()} />} />
      <BudgetSectionTabs />
      <BudgetMatrix
        categories={operationalCategories}
        months={operationalMonths}
        lines={lines}
        totalTitle="Итого по месяцам"
      />
    </>
  );
}

export function BudgetLinesPage() {
  const { addBudgetLine } = useStore();
  const lines = useBudgetLines();
  const [form, setForm] = useState<NewBudgetLineInput>(emptyLine);
  const [message, setMessage] = useState("");

  const setAmount = (amountWithoutTax: number, taxAmount = form.taxAmount) => {
    setForm((current) => ({ ...current, amountWithoutTax, taxAmount, amountWithTax: amountWithoutTax + taxAmount }));
  };

  const createLine = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.itemName.trim()) {
      setMessage("Укажите название бюджетной строки.");
      return;
    }
    addBudgetLine(form);
    setForm(emptyLine);
    setMessage("Бюджетная строка добавлена.");
  };

  return (
    <>
      <PageHeader
        title="Бюджетные строки"
        description="Единый реестр строк бюджета запуска и операционного бюджета."
        actions={
          <>
            <Link href="/budget/lines/new" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              <Plus aria-hidden="true" />
              Создать строку
            </Link>
            <ExportButton lines={lines} />
          </>
        }
      />
      <BudgetSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-4 p-4">
        <h3 className="text-lg font-semibold">Добавить ручную строку</h3>
        <form className="mt-4 grid gap-3 lg:grid-cols-4" onSubmit={createLine}>
          <Field label="Месяц">
            <input className={inputClass} type="date" value={form.periodMonth} onChange={(event) => setForm({ ...form, periodMonth: event.target.value })} />
          </Field>
          <SelectField label="Тип бюджета" value={form.budgetType} options={[...BUDGET_TYPES]} onChange={(value) => setForm({ ...form, budgetType: value as BudgetLine["budgetType"] })} />
          <Field label="Департамент">
            <input className={inputClass} value={form.departmentName ?? ""} onChange={(event) => setForm({ ...form, departmentName: event.target.value })} />
          </Field>
          <Field label="Категория">
            <input className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} />
          </Field>
          <Field label="Статья">
            <input className={inputClass} value={form.itemName} onChange={(event) => setForm({ ...form, itemName: event.target.value })} />
          </Field>
          <NumberField label="Без налогов" value={form.amountWithoutTax} onChange={(value) => setAmount(value)} />
          <NumberField label="Налоги" value={form.taxAmount} onChange={(value) => setAmount(form.amountWithoutTax, value)} />
          <SelectField label="Источник оплаты" value={form.paymentOwner} options={[...PAYMENT_OWNERS]} onChange={(value) => setForm({ ...form, paymentOwner: value as BudgetLine["paymentOwner"] })} />
          <SelectField label="Статус" value={form.status} options={[...BUDGET_STATUSES]} onChange={(value) => setForm({ ...form, status: value as BudgetLine["status"] })} />
          <label className="flex items-center gap-2 pt-7 text-sm">
            <input type="checkbox" checked={form.ownerDecisionRequired} onChange={(event) => setForm({ ...form, ownerDecisionRequired: event.target.checked })} />
            Нужно решение заказчика / собственника
          </label>
          <div className="lg:col-span-2">
            <Field label="Комментарий">
              <input className={inputClass} value={form.comment ?? ""} onChange={(event) => setForm({ ...form, comment: event.target.value })} />
            </Field>
          </div>
          <div className="flex items-end">
            <Button type="submit"><Plus aria-hidden="true" />Добавить строку</Button>
          </div>
        </form>
      </Card>
      <BudgetLinesTable lines={lines} />
    </>
  );
}

export function BudgetScenariosPage() {
  const { budgetScenarios, addBudgetScenario, updateBudgetScenario } = useStore();
  const [form, setForm] = useState<NewBudgetScenarioInput>(emptyScenario);
  const [message, setMessage] = useState("");

  const createScenario = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setMessage("Укажите название сценария.");
      return;
    }
    addBudgetScenario(form);
    setForm(emptyScenario);
    setMessage("Сценарий бюджета создан.");
  };

  return (
    <>
      <PageHeader title="Сценарии бюджета" description="Рабочие сценарии запуска, ramp-up, зимнего режима и модели платы УК." />
      <SettingsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-4 p-4">
        <h3 className="text-lg font-semibold">Создать сценарий</h3>
        <form className="mt-4 grid gap-3 lg:grid-cols-3" onSubmit={createScenario}>
          <Field label="Название"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
          <Field label="Дата открытия"><input className={inputClass} type="date" value={form.openingDate} onChange={(event) => setForm({ ...form, openingDate: event.target.value })} /></Field>
          <Field label="Статус"><input className={inputClass} value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })} /></Field>
          <Field label="Сезонность"><input className={inputClass} value={form.seasonalityModel} onChange={(event) => setForm({ ...form, seasonalityModel: event.target.value })} /></Field>
          <Field label="Плата УК"><input className={inputClass} value={form.managementFeeModel} onChange={(event) => setForm({ ...form, managementFeeModel: event.target.value })} /></Field>
          <Field label="Зимний режим"><input className={inputClass} value={form.winterMode ?? ""} onChange={(event) => setForm({ ...form, winterMode: event.target.value })} /></Field>
          <div className="lg:col-span-3"><Field label="Описание"><textarea className={textareaClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
          <Button type="submit"><Plus aria-hidden="true" />Создать сценарий</Button>
        </form>
      </Card>
      <div className="grid gap-4">
        {budgetScenarios.map((scenario) => (
          <ScenarioCard key={scenario.id} scenario={scenario} onChange={updateBudgetScenario} />
        ))}
      </div>
    </>
  );
}

export function BudgetOwnerDecisionsPage() {
  const lines = useBudgetLines();
  const decisionLines = lines.filter((line) => line.ownerDecisionRequired || line.status === "На согласовании" || line.paymentOwner === "Не определено");

  return (
    <>
      <PageHeader title="Решения заказчика по бюджету" description="Сводка вопросов бюджета, которые требуют позиции заказчика / собственника." actions={<ExportButton lines={lines} />} />
      <BudgetSectionTabs />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <Card className="p-4">
          <h3 className="text-lg font-semibold">Контрольные решения</h3>
          <div className="mt-4 grid gap-2">
            {budgetOwnerDecisionTopics.map((topic) => (
              <div key={topic} className="rounded-md border border-border p-3 text-sm">{topic}</div>
            ))}
          </div>
        </Card>
        <BudgetLinesTable lines={decisionLines} showActions />
      </div>
    </>
  );
}

export function BudgetChartOfAccountsPage() {
  const { budgetAccounts, updateBudgetAccount } = useStore();
  const accounts = budgetAccounts.toSorted((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      <PageHeader
        title="Настройка статей бюджета"
        description="Этот раздел используется для настройки соответствия между бюджетными строками приложения и строками финмодели. Обычным пользователям этот раздел не требуется."
        actions={
          <>
            <Link href="/budget/settings" className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">Настройки бюджета</Link>
            <Link href="/budget/export-model" className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">Экспорт в финмодель</Link>
          </>
        }
      />
      <SettingsSectionTabs />
      <Card className="mb-4 border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
        Этот раздел используется для настройки соответствия между бюджетными строками приложения и строками финмодели. Обычным пользователям этот раздел не требуется.
      </Card>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1280px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-3 py-3">Код</th>
                <th className="px-3 py-3">Статья</th>
                <th className="px-3 py-3">Раздел</th>
                <th className="px-3 py-3">Департамент</th>
                <th className="px-3 py-3">Признаки</th>
                <th className="px-3 py-3">Лист финмодели</th>
                <th className="px-3 py-3">Строка финмодели</th>
                <th className="px-3 py-3">Действие</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((account) => (
                <BudgetAccountRow key={account.id} account={account} onSave={updateBudgetAccount} />
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function BudgetVersionsPage() {
  const { budgetVersions, createBudgetVersionFromCurrent, updateBudgetVersion } = useStore();
  const [form, setForm] = useState<NewBudgetVersionInput>({
    name: "Версия бюджета для согласования",
    description: "Версия создана на основе текущих бюджетных строк штаба запуска.",
    status: "Черновик",
    createdBy: "UPRO GROUP",
    approvedBy: "",
    approvedAt: null
  });
  const [message, setMessage] = useState("");

  const createVersion = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const version = createBudgetVersionFromCurrent(form);
    setMessage(`Создана версия ${version.versionNumber}. Строки бюджета зафиксированы для экспорта и согласования.`);
  };

  return (
    <>
      <PageHeader title="Версии бюджета" description="Рабочие, согласованные и архивные версии бюджета для передачи в финмодель." />
      <SettingsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-4 p-4">
        <h3 className="text-lg font-semibold">Создать версию на основе текущих строк</h3>
        <form className="mt-4 grid gap-3 lg:grid-cols-3" onSubmit={createVersion}>
          <Field label="Название"><input className={inputClass} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} /></Field>
          <SelectField label="Статус" value={form.status} options={["Черновик", "На согласовании", "Утверждена", "Архив"]} onChange={(value) => setForm({ ...form, status: value })} />
          <Field label="Создал"><input className={inputClass} value={form.createdBy ?? ""} onChange={(event) => setForm({ ...form, createdBy: event.target.value })} /></Field>
          <div className="lg:col-span-3"><Field label="Описание"><textarea className={textareaClass} value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></Field></div>
          <Button type="submit"><Plus aria-hidden="true" />Создать версию</Button>
        </form>
      </Card>
      <div className="grid gap-3">
        {budgetVersions.map((version) => (
          <Card key={version.id} className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-semibold">{version.versionNumber} — {version.name}</h3>
                  <Badge tone={version.status === "Утверждена" ? "success" : version.status === "Архив" ? "neutral" : "warning"}>{version.status}</Badge>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted">{version.description}</p>
                <p className="mt-2 text-xs text-muted">Создал: {version.createdBy || "не указано"} · Утвердил: {version.approvedBy || "не указано"}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {["На согласовании", "Утверждена", "Архив"].map((status) => (
                  <Button key={status} variant="secondary" onClick={() => updateBudgetVersion(version.id, { status })}>{status}</Button>
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}

export function BudgetExportModelPage() {
  const { budgetAccounts, budgetAssumptions, budgetScenarios, budgetVersions, managementFeeSettings } = useStore();
  const lines = useBudgetLines();
  const [versionId, setVersionId] = useState("current");
  const [scenarioId, setScenarioId] = useState("all");
  const [format, setFormat] = useState("Полный бюджет УК");
  const currentVersionId = budgetVersions.find((version) => version.versionNumber === "БЮД-2026-001")?.id ?? budgetVersions.at(-1)?.id;
  const filteredLines = lines.filter((line) => {
    const versionMatches = versionId === "all" || (versionId === "current" ? !line.budgetVersionId || line.budgetVersionId === currentVersionId : line.budgetVersionId === versionId);
    const scenarioMatches = scenarioId === "all" || line.scenarioId === scenarioId;
    return versionMatches && scenarioMatches;
  });

  return (
    <>
      <PageHeader
        title="Экспорт в финмодель"
        description="XLSX-выгрузка в структуре, которую можно перенести в Google Sheets / полную финансовую модель."
        actions={
          <Button data-readonly-safe="true" onClick={() => void exportBudgetModelXlsx({ lines: filteredLines, accounts: budgetAccounts, assumptions: budgetAssumptions, managementFeeSettings, format })}>
            <Download aria-hidden="true" />
            Скачать XLSX
          </Button>
        }
      />
      <BudgetSectionTabs />
      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Field label="Версия бюджета">
            <select className={inputClass} value={versionId} onChange={(event) => setVersionId(event.target.value)}>
              <option value="current">Текущие строки</option>
              <option value="all">Все строки</option>
              {budgetVersions.map((version) => <option key={version.id} value={version.id}>{version.versionNumber} — {version.name}</option>)}
            </select>
          </Field>
          <Field label="Сценарий">
            <select className={inputClass} value={scenarioId} onChange={(event) => setScenarioId(event.target.value)}>
              <option value="all">Все сценарии</option>
              {budgetScenarios.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
            </select>
          </Field>
          <SelectField label="Формат" value={format} options={["Полный бюджет УК", "Короткий отчёт заказчику / собственнику", "Только budget_lines", "Только pre-opening", "Только ФОТ"]} onChange={setFormat} />
        </div>
      </Card>
      <BudgetKpis kpis={calculateBudgetKpis(filteredLines)} />
      <Card className="mt-4 p-4">
        <h3 className="text-lg font-semibold">Состав выгрузки</h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          В выбранный файл попадёт {filteredLines.length} строк. Для формата “Полный бюджет УК” формируются листы:
          Свод, Pre-opening, Операционный бюджет, ФОТ, Договоры, Закупки, Cash gap, Решения заказчика и Маппинг статей.
        </p>
      </Card>
    </>
  );
}

export function BudgetManagementFeePage() {
  const { budgetAssumptions, managementFeeSettings, updateBudgetAssumption, updateManagementFeeSettings } = useStore();
  const rows = calculateManagementFee(budgetAssumptions.toSorted((a, b) => a.periodMonth.localeCompare(b.periodMonth)), managementFeeSettings);
  const totalFee = rows.reduce((total, row) => total + row.fee, 0);

  return (
    <>
      <PageHeader title="Плата УК" description="Расчёт двух сценариев платы управляющей компании от введённой вручную выручки и GOP по месяцам." />
      <SettingsSectionTabs />
      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <SelectField
            label="Выбранный сценарий"
            value={managementFeeSettings.selectedScenario}
            options={["7,5% от выручки", "2% от выручки + 10% от положительного GOP"]}
            onChange={(value) => updateManagementFeeSettings({ selectedScenario: value as typeof managementFeeSettings.selectedScenario })}
          />
          <label className="flex items-center gap-2 pt-7 text-sm">
            <input type="checkbox" checked={managementFeeSettings.ownerDecisionRequired} onChange={(event) => updateManagementFeeSettings({ ownerDecisionRequired: event.target.checked })} />
            Требуется решение заказчика / собственника
          </label>
          <Info label="Расчётная плата УК июль-декабрь" value={money(totalFee)} />
          <div className="lg:col-span-3"><Field label="Комментарий"><textarea className={textareaClass} value={managementFeeSettings.comment} onChange={(event) => updateManagementFeeSettings({ comment: event.target.value })} /></Field></div>
        </div>
      </Card>
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-3 py-3">Месяц</th>
                <th className="px-3 py-3">Выручка номерного фонда</th>
                <th className="px-3 py-3">Общая выручка</th>
                <th className="px-3 py-3">GOP</th>
                <th className="px-3 py-3">Загрузка</th>
                <th className="px-3 py-3">ADR</th>
                <th className="px-3 py-3">Плата УК</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-t border-border">
                  <td className="px-3 py-3 font-medium">{formatDate(row.periodMonth)}</td>
                  <td className="px-3 py-3"><input className={inputClass} type="number" value={row.roomRevenue} onChange={(event) => updateBudgetAssumption(row.id, { roomRevenue: Number(event.target.value) })} /></td>
                  <td className="px-3 py-3"><input className={inputClass} type="number" value={row.totalRevenue} onChange={(event) => updateBudgetAssumption(row.id, { totalRevenue: Number(event.target.value) })} /></td>
                  <td className="px-3 py-3"><input className={inputClass} type="number" value={row.gop} onChange={(event) => updateBudgetAssumption(row.id, { gop: Number(event.target.value) })} /></td>
                  <td className="px-3 py-3"><input className={inputClass} type="number" value={row.occupancy ?? 0} onChange={(event) => updateBudgetAssumption(row.id, { occupancy: Number(event.target.value) })} /></td>
                  <td className="px-3 py-3"><input className={inputClass} type="number" value={row.adr ?? 0} onChange={(event) => updateBudgetAssumption(row.id, { adr: Number(event.target.value) })} /></td>
                  <td className="px-3 py-3 font-semibold">{money(row.fee)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function BudgetWinterModePage() {
  const { winterModeSettings, updateWinterModeSettings } = useStore();

  return (
    <>
      <PageHeader title="Зимний режим" description="Сценарии зимней эксплуатации объекта и управленческие последствия по ФОТ, коммунальным расходам и выручке." />
      <SettingsSectionTabs />
      <Card className="p-4">
        <div className="grid gap-3 lg:grid-cols-2">
          <SelectField
            label="Сценарий"
            value={winterModeSettings.selectedScenario}
            options={["Полная работа", "Оптимизированная работа", "Консервация части корпуса", "Только группы / долгосрочное проживание", "Закрытие части инфраструктуры"]}
            onChange={(value) => updateWinterModeSettings({ selectedScenario: value })}
          />
          <label className="flex items-center gap-2 pt-7 text-sm">
            <input type="checkbox" checked={winterModeSettings.ownerDecisionRequired} onChange={(event) => updateWinterModeSettings({ ownerDecisionRequired: event.target.checked })} />
            Требуется решение заказчика / собственника
          </label>
          <div className="lg:col-span-2"><Field label="Описание"><textarea className={textareaClass} value={winterModeSettings.description} onChange={(event) => updateWinterModeSettings({ description: event.target.value })} /></Field></div>
          <Field label="Влияние на ФОТ"><textarea className={textareaClass} value={winterModeSettings.payrollImpact} onChange={(event) => updateWinterModeSettings({ payrollImpact: event.target.value })} /></Field>
          <Field label="Влияние на коммунальные"><textarea className={textareaClass} value={winterModeSettings.utilitiesImpact} onChange={(event) => updateWinterModeSettings({ utilitiesImpact: event.target.value })} /></Field>
          <Field label="Влияние на выручку"><textarea className={textareaClass} value={winterModeSettings.revenueImpact} onChange={(event) => updateWinterModeSettings({ revenueImpact: event.target.value })} /></Field>
          <Field label="Риски"><textarea className={textareaClass} value={winterModeSettings.risks} onChange={(event) => updateWinterModeSettings({ risks: event.target.value })} /></Field>
        </div>
      </Card>
    </>
  );
}

function useBudgetLines() {
  const { budgetLines, staffPlanPositions, outlets, budgetAccounts } = useStore();
  return useMemo(
    () => enrichBudgetLinesWithAccounts(getAllBudgetLines(budgetLines, staffPlanPositions, outlets), budgetAccounts),
    [budgetAccounts, budgetLines, outlets, staffPlanPositions]
  );
}

function BudgetKpis({ kpis }: { kpis: ReturnType<typeof calculateBudgetKpis> }) {
  const items = [
    ["Бюджет запуска всего", money(kpis.preopeningTotal)],
    ["ФОТ до открытия", money(kpis.fotBeforeOpening)],
    ["Операционный бюджет июля", money(kpis.operationalJuly)],
    ["Операционный бюджет июль-декабрь", money(kpis.operationalJulDec)],
    ["Строк на согласовании", kpis.pendingLines],
    ["Решений заказчика по бюджету", kpis.ownerDecisionLines],
    ["Расходы заказчика / собственника", money(kpis.ownerExpenses)],
    ["Не определён источник оплаты", kpis.undefinedPayment]
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(([label, value]) => (
        <Card key={label} className="p-3">
          <p className="text-xs text-muted">{label}</p>
          <p className="mt-1 break-words text-xl font-semibold">{value}</p>
        </Card>
      ))}
    </div>
  );
}

function BudgetMatrix({ categories, months, lines, totalTitle }: { categories: string[]; months: string[]; lines: BudgetLine[]; totalTitle: string }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="bg-surface-muted text-xs uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Категория</th>
              {months.map((month) => <th key={month} className="px-4 py-3">{monthLabels[month]}</th>)}
              <th className="px-4 py-3">Итого</th>
            </tr>
          </thead>
          <tbody>
            {categories.map((category) => (
              <tr key={category} className="border-t border-border">
                <td className="px-4 py-3 font-medium">{category}</td>
                {months.map((month) => <td key={month} className="px-4 py-3">{money(groupSum(lines, (line) => line.category === category && line.periodMonth === month))}</td>)}
                <td className="px-4 py-3 font-semibold">{money(groupSum(lines, (line) => line.category === category))}</td>
              </tr>
            ))}
            <tr className="border-t border-border bg-surface-muted font-semibold">
              <td className="px-4 py-3">{totalTitle}</td>
              {months.map((month) => <td key={month} className="px-4 py-3">{money(groupSum(lines, (line) => line.periodMonth === month))}</td>)}
              <td className="px-4 py-3">{money(groupSum(lines, () => true))}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function BudgetLinesTable({ lines, showActions = false }: { lines: BudgetLine[]; showActions?: boolean }) {
  return (
    <Card className="overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1180px] text-left text-sm">
          <thead className="bg-surface-muted text-xs uppercase text-muted">
            <tr>
              <th className="px-3 py-3">Период</th>
              <th className="px-3 py-3">Тип</th>
              <th className="px-3 py-3">Департамент</th>
              <th className="px-3 py-3">Аутлет</th>
              <th className="px-3 py-3">Категория</th>
              <th className="px-3 py-3">Статья бюджета</th>
              <th className="px-3 py-3">Статья</th>
              <th className="px-3 py-3">Без налогов</th>
              <th className="px-3 py-3">Налоги</th>
              <th className="px-3 py-3">С налогами</th>
              <th className="px-3 py-3">Оплата</th>
              <th className="px-3 py-3">Статус</th>
              <th className="px-3 py-3">Решение</th>
              {showActions ? <th className="px-3 py-3">Действия</th> : null}
            </tr>
          </thead>
          <tbody>
            {lines.map((line) => (
              <tr key={line.id} className="border-t border-border align-top">
                <td className="px-3 py-3">{formatDate(line.periodMonth)}</td>
                <td className="px-3 py-3">{line.budgetType}</td>
                <td className="px-3 py-3">{line.departmentName || "Не указано"}</td>
                <td className="px-3 py-3">{line.outletName || "—"}</td>
                <td className="px-3 py-3">{line.category}</td>
                <td className="px-3 py-3">{line.budgetAccountId || "Не выбрана"}</td>
                <td className="px-3 py-3">
                  <Link href={`/budget/lines/${line.id}`} className="font-medium text-primary">{line.itemName}</Link>
                  {line.comment ? <p className="mt-1 line-clamp-2 text-xs text-muted">{line.comment}</p> : null}
                </td>
                <td className="px-3 py-3">{money(line.amountWithoutTax)}</td>
                <td className="px-3 py-3">{money(line.taxAmount)}</td>
                <td className="px-3 py-3 font-semibold">{money(line.amountWithTax)}</td>
                <td className="px-3 py-3"><Badge tone={line.paymentOwner === "Не определено" ? "warning" : "neutral"}>{line.paymentOwner}</Badge></td>
                <td className="px-3 py-3"><Badge tone={line.status === "Утверждено" ? "success" : line.status === "Отклонено" ? "danger" : "warning"}>{line.status}</Badge></td>
                <td className="px-3 py-3">{line.ownerDecisionRequired ? <Badge tone="warning">нужно</Badge> : <Badge>нет</Badge>}</td>
                {showActions ? (
                  <td className="px-3 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link href={`/budget/lines/${line.id}`} className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                        Связать с бюджетной строкой
                      </Link>
                      <BudgetLineQuickActions line={line} />
                    </div>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function BudgetLineQuickActions({ line }: { line: BudgetLine }) {
  const { createMemoFromBudgetLine, createActionFromBudgetLine } = useStore();

  return (
    <>
      <Button variant="secondary" onClick={() => createMemoFromBudgetLine(line.id)}>
        <FileText aria-hidden="true" />
        Создать служебную записку
      </Button>
      <Button variant="secondary" onClick={() => createActionFromBudgetLine(line.id)}>
        <ListPlus aria-hidden="true" />
        Создать поручение
      </Button>
    </>
  );
}

export function BudgetLineDetailPage({ id }: { id: string }) {
  const {
    budgetScenarios,
    budgetAccounts,
    budgetVersions,
    propertySettings,
    brandSettings,
    updateBudgetLine,
    deleteBudgetLine,
    createMemoFromBudgetLine,
    createActionFromBudgetLine,
    addAgendaFromSource
  } = useStore();
  const router = useRouter();
  const line = useBudgetLines().find((item) => item.id === id);
  const scenario = line ? budgetScenarios.find((item) => item.id === line.scenarioId) : undefined;
  const account = line ? budgetAccounts.find((item) => item.id === line.budgetAccountId || item.code === line.budgetAccountId) : undefined;
  const version = line ? budgetVersions.find((item) => item.id === line.budgetVersionId) : undefined;
  if (!line) {
    return (
      <>
        <PageHeader title="Бюджетная строка" description="Строка не найдена." />
        <BudgetSectionTabs />
        <Link href="/budget/lines" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          Вернуться к списку
        </Link>
      </>
    );
  }

  const canMutate = !line.id.startsWith("staff-budget-");
  const updateStatus = (status: BudgetLine["status"]) => {
    if (canMutate) {
      updateBudgetLine(line.id, { status, ownerDecisionRequired: status === "На согласовании" ? true : line.ownerDecisionRequired });
    }
  };
  const removeLine = () => {
    if (!canMutate) {
      return;
    }
    if (confirm("Удалить бюджетную строку? Связь с потребностью запуска будет очищена.")) {
      deleteBudgetLine(line.id);
      router.push("/budget/lines");
    }
  };

  return (
    <>
      <PageHeader
        title={line.itemName}
        description="Карточка бюджетной строки с согласованием, связями и влиянием на финансирование запуска."
        actions={
          <>
            <Link href="/budget/lines" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              <ArrowLeft aria-hidden="true" />
              Все строки
            </Link>
            <EntityActionsMenu>
              <Link href={`/budget/lines/${line.id}/edit`} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-surface-muted">Редактировать</Link>
              <Button variant="secondary" disabled={!canMutate} onClick={() => updateStatus("На согласовании")}><Send aria-hidden="true" />Отправить на согласование</Button>
              <Button variant="secondary" disabled={!canMutate} onClick={() => updateStatus("Утверждено")}><CheckCircle2 aria-hidden="true" />Утвердить</Button>
              <Button variant="secondary" disabled={!canMutate} onClick={() => updateStatus("Отклонено")}><XCircle aria-hidden="true" />Отклонить</Button>
              <Button variant="secondary" disabled={!canMutate} onClick={() => createMemoFromBudgetLine(line.id)}><FileText aria-hidden="true" />Создать служебную записку</Button>
              <Button variant="secondary" disabled={!canMutate} onClick={() => createActionFromBudgetLine(line.id)}><ListPlus aria-hidden="true" />Создать поручение</Button>
              <Button variant="secondary" disabled={!canMutate} onClick={() => addAgendaFromSource("budget_line", line.id)}>Добавить в совещание</Button>
              <Button data-readonly-safe="true" onClick={() => void downloadDocx(`budget-line-${line.id}.docx`, budgetLineToDocxParagraphs(line, { property: propertySettings, brand: brandSettings }))}><Download aria-hidden="true" />Скачать карточку DOCX</Button>
              <Button variant="danger" disabled={!canMutate} onClick={removeLine}><Trash2 aria-hidden="true" />Удалить / архивировать</Button>
              <ClientActions sourceType="budget_line" sourceId={line.id} />
            </EntityActionsMenu>
          </>
        }
      />
      <BudgetSectionTabs />
      {line.id.startsWith("staff-budget-") ? (
        <Card className="mb-4 border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          Эта строка автоматически рассчитана из плана персонала. Для изменения суммы отредактируйте позицию на странице “План персонала и ФОТ”.
        </Card>
      ) : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Info label="Месяц" value={formatDate(line.periodMonth)} />
            <Info label="Сценарий" value={scenario?.name || "Base"} />
            <Info label="Тип бюджета" value={line.budgetType} />
            <Info label="Департамент" value={line.departmentName || "Не указан"} />
            <Info label="Аутлет" value={line.outletName || "Не указан"} />
            <Info label="Категория" value={line.category} />
            <Info label="Статья" value={line.itemName} />
            <Info label="Статья бюджета" value={account ? `${account.code} — ${account.name}` : "Не выбрана"} />
            <Info label="Версия бюджета" value={version ? `${version.versionNumber} — ${version.name}` : "Текущие строки"} />
            <Info label="Сумма без налогов" value={money(line.amountWithoutTax)} />
            <Info label="Налог" value={money(line.taxAmount)} />
            <Info label="Сумма с налогами" value={money(line.amountWithTax)} />
            <Info label="Кто оплачивает" value={line.paymentOwner} />
            <Info label="Статус" value={line.status} />
            <Info label="Источник" value={line.sourceType || "Не указан"} />
            <Info label="Требуется решение заказчика / собственника" value={line.ownerDecisionRequired ? "Да" : "Нет"} />
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-base font-semibold">Комментарий</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{line.comment || "Комментарий не указан."}</p>
          </div>
          <div className="mt-5">
            <ClientStatusBlock item={line} />
          </div>
        </Card>
        <aside className="grid gap-4 content-start">
          <RelatedRecordsPanel
            sourceType="budget_line"
            sourceId={line.id}
            emptyActions={
              <>
                <Button variant="secondary" disabled={!canMutate} onClick={() => createMemoFromBudgetLine(line.id)}>Создать записку</Button>
                <Button variant="secondary" disabled={!canMutate} onClick={() => createActionFromBudgetLine(line.id)}>Создать поручение</Button>
              </>
            }
          />
        </aside>
      </div>
    </>
  );
}

export function BudgetLineEditPage({ id }: { id: string }) {
  const router = useRouter();
  const { updateBudgetLine } = useStore();
  const line = useBudgetLines().find((item) => item.id === id);

  if (!line) {
    return (
      <>
        <PageHeader title="Редактирование бюджетной строки" description="Строка не найдена." />
        <BudgetSectionTabs />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Редактировать бюджетную строку" description={line.itemName} />
      <BudgetSectionTabs />
      <BudgetLineForm
        initial={line}
        submitLabel="Сохранить изменения"
        onSubmit={(input) => {
          updateBudgetLine(line.id, input);
          router.push(`/budget/lines/${line.id}`);
        }}
      />
    </>
  );
}

export function BudgetLineNewPage() {
  const router = useRouter();
  const { addBudgetLine } = useStore();

  return (
    <>
      <PageHeader title="Создать бюджетную строку" description="Ручное добавление строки бюджета запуска или операционного бюджета." />
      <BudgetSectionTabs />
      <BudgetLineForm
        initial={emptyLine}
        submitLabel="Создать строку"
        onSubmit={(input) => {
          const line = addBudgetLine(input);
          router.push(`/budget/lines/${line.id}`);
        }}
      />
    </>
  );
}

export function BudgetCashGapPage() {
  const { launchNeeds } = useStore();
  const lines = useBudgetLines();
  const kpis = calculateBudgetKpis(lines);
  const cashGap = calculateCashGap(lines, launchNeeds);
  const approved = groupSum(lines, (line) => line.status === "Утверждено");
  const pending = groupSum(lines, (line) => line.status === "На согласовании");
  const undefinedPayment = groupSum(lines, (line) => line.paymentOwner === "Не определено" && line.status !== "Отклонено");
  const owner = groupSum(lines, (line) => line.paymentOwner === "Собственник" && line.status !== "Отклонено");
  const object = groupSum(lines, (line) => line.paymentOwner === "Объект" && line.status !== "Отклонено");

  return (
    <>
      <PageHeader title="Потребность в финансировании" description="Cash gap по строкам, где платит собственник или источник оплаты не определён." actions={<ExportButton lines={lines} />} />
      <BudgetSectionTabs />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Бюджет запуска всего", kpis.preopeningTotal],
          ["Утверждено", approved],
          ["На согласовании", pending],
          ["Без источника оплаты", undefinedPayment],
          ["Расходы заказчика / собственника", owner],
          ["Расходы объекта", object],
          ["Cash gap всего", cashGap.total],
          ["Август-декабрь", cashGap.augustDecember]
        ].map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-xl font-semibold">{money(value as number)}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-5 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Период</th>
                <th className="px-4 py-3">Cash gap</th>
                <th className="px-4 py-3">Комментарий</th>
              </tr>
            </thead>
            <tbody>
              {cashGap.byMonth.map((row) => (
                <tr key={row.month} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{formatDate(row.month)}</td>
                  <td className="px-4 py-3 font-semibold">{money(row.amount)}</td>
                  <td className="px-4 py-3 text-muted">Собственник + не определён источник оплаты, без отклонённых строк.</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

export function BudgetPackagePage() {
  const { launchNeeds, propertySettings, brandSettings } = useStore();
  const lines = useBudgetLines();
  const kpis = calculateBudgetKpis(lines);
  const cashGap = calculateCashGap(lines, launchNeeds);

  return (
    <>
      <PageHeader
        title="Бюджетный пакет заказчика / собственника"
        description="Документ для согласования бюджета запуска, операционного бюджета, cash gap и решений заказчика / собственника."
        actions={<Button data-readonly-safe="true" onClick={() => void downloadDocx("budget-owner-package.docx", budgetPackageToDocxParagraphs(lines, { property: propertySettings, brand: brandSettings }))}><Download aria-hidden="true" />Скачать DOCX</Button>}
      />
      <OwnerPackageSectionTabs />
      <Card className="bg-[#fbfaf6] p-5">
        <article className="mx-auto max-w-4xl rounded-md border border-border bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase text-muted">{brandSettings.documentSignature}</p>
          <h2 className="mt-2 text-2xl font-semibold">Бюджетный пакет заказчика / собственника</h2>
          <p className="mt-3 text-sm leading-6 text-muted">
            UPRO GROUP фиксирует, что бюджет запуска составляет {money(kpis.preopeningTotal)}, ФОТ до открытия — {money(kpis.fotBeforeOpening)}.
            Потребность в финансировании по строкам заказчика / собственника и строкам без источника оплаты составляет {money(cashGap.total)}.
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Info label="Бюджет запуска" value={money(kpis.preopeningTotal)} />
            <Info label="Операционный бюджет июль-декабрь" value={money(kpis.operationalJulDec)} />
            <Info label="ФОТ до открытия" value={money(kpis.fotBeforeOpening)} />
            <Info label="Строки на согласовании" value={String(kpis.pendingLines)} />
            <Info label="Строки без источника оплаты" value={String(kpis.undefinedPayment)} />
            <Info label="Cash gap" value={money(cashGap.total)} />
          </div>
          <section className="mt-6 border-t border-border pt-5">
            <h3 className="text-lg font-semibold">Рекомендации UPRO GROUP</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              Предлагаем утвердить строки на согласовании, определить источник оплаты по незакрытым строкам и закрепить график финансирования запуска до ближайшего штаба.
            </p>
          </section>
        </article>
      </Card>
    </>
  );
}

function BudgetLineForm({ initial, submitLabel, onSubmit }: { initial: NewBudgetLineInput; submitLabel: string; onSubmit: (input: NewBudgetLineInput) => void }) {
  const { budgetAccounts, budgetVersions } = useStore();
  const [form, setForm] = useState<NewBudgetLineInput>(initial);

  useEffect(() => {
    setForm(initial);
  }, [initial]);

  const setAmount = (amountWithoutTax: number, taxAmount = form.taxAmount) => {
    setForm((current) => ({ ...current, amountWithoutTax, taxAmount, amountWithTax: amountWithoutTax + taxAmount }));
  };

  return (
    <Card className="p-4">
      <form className="grid gap-3 lg:grid-cols-3" onSubmit={(event) => { event.preventDefault(); onSubmit(form); }}>
        <Field label="Месяц"><input className={inputClass} type="date" value={form.periodMonth} onChange={(event) => setForm({ ...form, periodMonth: event.target.value })} /></Field>
        <SelectField label="Тип бюджета" value={form.budgetType} options={[...BUDGET_TYPES]} onChange={(value) => setForm({ ...form, budgetType: value as BudgetLine["budgetType"] })} />
        <Field label="Департамент"><input className={inputClass} value={form.departmentName ?? ""} onChange={(event) => setForm({ ...form, departmentName: event.target.value })} /></Field>
        <Field label="Аутлет"><input className={inputClass} value={form.outletName ?? ""} onChange={(event) => setForm({ ...form, outletName: event.target.value })} /></Field>
        <Field label="Категория"><input className={inputClass} value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })} /></Field>
        <Field label="Статья"><input className={inputClass} value={form.itemName} onChange={(event) => setForm({ ...form, itemName: event.target.value })} /></Field>
        <Field label="Статья бюджета">
          <select className={inputClass} value={form.budgetAccountId ?? ""} onChange={(event) => setForm({ ...form, budgetAccountId: event.target.value || null })}>
            <option value="">Не выбрана</option>
            {budgetAccounts.toSorted((a, b) => a.sortOrder - b.sortOrder).map((account) => (
              <option key={account.id} value={account.id}>{account.code} — {account.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Версия бюджета">
          <select className={inputClass} value={form.budgetVersionId ?? ""} onChange={(event) => setForm({ ...form, budgetVersionId: event.target.value || null })}>
            <option value="">Текущие строки</option>
            {budgetVersions.map((version) => (
              <option key={version.id} value={version.id}>{version.versionNumber} — {version.name}</option>
            ))}
          </select>
        </Field>
        <NumberField label="Сумма без налогов" value={form.amountWithoutTax} onChange={(value) => setAmount(value)} />
        <NumberField label="Налог" value={form.taxAmount} onChange={(value) => setAmount(form.amountWithoutTax, value)} />
        <NumberField label="Сумма с налогами" value={form.amountWithTax} onChange={(value) => setForm({ ...form, amountWithTax: value })} />
        <SelectField label="Кто оплачивает" value={form.paymentOwner} options={[...PAYMENT_OWNERS]} onChange={(value) => setForm({ ...form, paymentOwner: value as BudgetLine["paymentOwner"] })} />
        <SelectField label="Статус" value={form.status} options={[...BUDGET_STATUSES]} onChange={(value) => setForm({ ...form, status: value as BudgetLine["status"] })} />
        <label className="flex items-center gap-2 pt-7 text-sm">
          <input type="checkbox" checked={form.ownerDecisionRequired} onChange={(event) => setForm({ ...form, ownerDecisionRequired: event.target.checked })} />
          Требуется решение заказчика / собственника
        </label>
        <div className="lg:col-span-3"><Field label="Комментарий"><textarea className={textareaClass} value={form.comment ?? ""} onChange={(event) => setForm({ ...form, comment: event.target.value })} /></Field></div>
        <div className="lg:col-span-3 flex justify-end">
          <Button type="submit"><Save aria-hidden="true" />{submitLabel}</Button>
        </div>
      </form>
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-5">{value}</dd>
    </div>
  );
}

function LinkedList({ title, items }: { title: string; items: Array<{ href: string; title: string; subtitle: string }> }) {
  return (
    <Card className="p-4">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-3 grid gap-2">
        {items.length ? items.map((item) => (
          <Link key={item.href} href={item.href} className="rounded-md border border-border p-3 hover:bg-surface-muted">
            <p className="text-sm font-medium">{item.title}</p>
            <p className="mt-1 text-xs text-muted">{item.subtitle}</p>
          </Link>
        )) : <p className="text-sm text-muted">Связей пока нет.</p>}
      </div>
    </Card>
  );
}

function BudgetAccountRow({ account, onSave }: { account: BudgetAccount; onSave: (id: string, patch: Partial<BudgetAccount>) => void }) {
  const [draft, setDraft] = useState(account);
  const flags = [
    ["Pre-opening", "isPreopening"],
    ["Opex", "isOperational"],
    ["CapEx", "isCapex"],
    ["ФОТ", "isPayroll"],
    ["Выручка", "isRevenue"]
  ] as const;

  useEffect(() => {
    setDraft(account);
  }, [account]);

  return (
    <tr className="border-t border-border align-top">
      <td className="px-3 py-3 font-mono text-xs">{account.code}</td>
      <td className="px-3 py-3"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></td>
      <td className="px-3 py-3"><input className={inputClass} value={draft.budgetSection} onChange={(event) => setDraft({ ...draft, budgetSection: event.target.value })} /></td>
      <td className="px-3 py-3"><input className={inputClass} value={draft.departmentName ?? ""} onChange={(event) => setDraft({ ...draft, departmentName: event.target.value })} /></td>
      <td className="px-3 py-3">
        <div className="grid gap-1">
          {flags.map(([label, key]) => (
            <label key={key} className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={draft[key]} onChange={(event) => setDraft({ ...draft, [key]: event.target.checked })} />
              {label}
            </label>
          ))}
        </div>
      </td>
      <td className="px-3 py-3"><input className={inputClass} value={draft.modelSheetName ?? ""} onChange={(event) => setDraft({ ...draft, modelSheetName: event.target.value })} /></td>
      <td className="px-3 py-3"><input className={inputClass} value={draft.modelRowLabel ?? ""} onChange={(event) => setDraft({ ...draft, modelRowLabel: event.target.value })} /></td>
      <td className="px-3 py-3"><Button variant="secondary" onClick={() => onSave(account.id, draft)}><Save aria-hidden="true" />Сохранить</Button></td>
    </tr>
  );
}

function ScenarioCard({ scenario, onChange }: { scenario: BudgetScenario; onChange: (id: string, patch: Partial<BudgetScenario>) => void }) {
  const [draft, setDraft] = useState(scenario);

  return (
    <Card className="p-4">
      <div className="grid gap-3 lg:grid-cols-3">
        <Field label="Название"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
        <Field label="Дата открытия"><input className={inputClass} type="date" value={draft.openingDate} onChange={(event) => setDraft({ ...draft, openingDate: event.target.value })} /></Field>
        <Field label="Статус"><input className={inputClass} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })} /></Field>
        <Field label="Сезонность"><input className={inputClass} value={draft.seasonalityModel} onChange={(event) => setDraft({ ...draft, seasonalityModel: event.target.value })} /></Field>
        <Field label="Плата УК"><input className={inputClass} value={draft.managementFeeModel} onChange={(event) => setDraft({ ...draft, managementFeeModel: event.target.value })} /></Field>
        <Field label="Зимний режим"><input className={inputClass} value={draft.winterMode ?? ""} onChange={(event) => setDraft({ ...draft, winterMode: event.target.value })} /></Field>
        <div className="lg:col-span-3"><Field label="Описание"><textarea className={textareaClass} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field></div>
      </div>
      <div className="mt-4 flex justify-end">
        <Button variant="secondary" onClick={() => onChange(scenario.id, draft)}><Save aria-hidden="true" />Сохранить изменения</Button>
      </div>
    </Card>
  );
}

function ExportButton({ lines }: { lines: BudgetLine[] }) {
  return (
    <Button data-readonly-safe="true" variant="secondary" onClick={() => void exportBudgetLinesXlsx(lines)}>
      <Download aria-hidden="true" />
      Экспорт бюджетных строк
    </Button>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </Field>
  );
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return (
    <Field label={label}>
      <input className={inputClass} type="number" value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </Field>
  );
}
