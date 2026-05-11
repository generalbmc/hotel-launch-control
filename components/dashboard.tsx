"use client";

import Link from "next/link";
import { AlertTriangle, CalendarClock, CheckCircle2, CheckSquare, FileArchive, FileText, GanttChartSquare, Hourglass, ListChecks, ShieldAlert, UserCheck, UsersRound, Wand2, WalletCards } from "lucide-react";
import { EntityCard } from "@/components/entity-list";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/status-badge";
import { Badge, Card, NextStepsPanel } from "@/components/ui";
import { calculateBudgetKpis, calculateCashGap, getAllBudgetLines, money as budgetMoney } from "@/lib/budget";
import { toDepartmentReadinessView, type DepartmentReadinessView } from "@/lib/departments";
import { calculateLaunchNeedKpis } from "@/lib/launch-needs";
import { entityTypeToRoute } from "@/lib/routes";
import { calculateStaffPlanKpis, money } from "@/lib/staff-plan";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { ActionItem, BudgetLine, LaunchEntity, LaunchNeed, Memo } from "@/lib/types";
import { formatDate, percent } from "@/lib/utils";

export function Dashboard() {
  const { entities, memos, actions, departments, staffing, staffPlanPositions, outlets, budgetLines, budgetVersions, managementFeeSettings, winterModeSettings, launchNeeds, launchScenarios, meetingAgendaItems, weeklyReports, propertySettings } = useStore();
  const todayKey = new Date().toISOString().slice(0, 10);
  const staleBorder = Date.now() - 3 * 24 * 60 * 60 * 1000;
  const activeEntities = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const criticalBlockers = activeEntities.filter((item) => item.type === "blocker" && getLaunchItemFlags(item).isCritical);
  const criticalRisks = activeEntities.filter((item) => item.type === "risk" && getLaunchItemFlags(item).isCritical);
  const overdue = activeEntities.filter((item) => getLaunchItemFlags(item).isOverdue);
  const ownerAttention = activeEntities.filter((item) => getLaunchItemFlags(item).needsOwnerAttention);
  const ownerRequired = activeEntities.filter(
    (item) => item.status === "Ожидает собственника" || (item.ownerActionRequired ?? item.ownerRequest).trim().length > 0 || item.escalationRequired
  );
  const uproPositionItems = activeEntities.filter(
    (item) => getLaunchItemFlags(item).isCritical && (item.uproPosition.trim().length > 0 || (item.uproRecommendation ?? "").trim().length > 0)
  );
  const memoRequired = activeEntities.filter((item) => getLaunchItemFlags(item).needsMemo);
  const dueSoon = activeEntities
    .filter((item) => getLaunchItemFlags(item).dueSoon)
    .sort((first, second) => new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime());
  const memosToSend = memos.filter((memo) => memo.status === "Создана" || memo.status === "К отправке").length + memoRequired.length;
  const openActions = actions.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const overdueActions = openActions.filter((item) => new Date(item.dueDate) < new Date());
  const criticalActions = openActions.filter((item) => item.priority === "Критический");
  const ownerActions = openActions.filter((item) => item.status === "Ожидает собственника");
  const dueSoonActions = openActions.filter((item) => new Date(item.dueDate).getTime() - Date.now() <= 7 * 24 * 60 * 60 * 1000 && new Date(item.dueDate).getTime() >= Date.now());
  const updatedToday = activeEntities.filter((item) => item.lastStatusUpdateAt?.slice(0, 10) === todayKey);
  const staleUpdates = activeEntities.filter((item) => !item.lastStatusUpdateAt || new Date(item.lastStatusUpdateAt).getTime() < staleBorder);
  const staffPlanKpis = calculateStaffPlanKpis(staffPlanPositions);
  const allBudgetLines = getAllBudgetLines(budgetLines, staffPlanPositions, outlets);
  const budgetKpis = calculateBudgetKpis(allBudgetLines);
  const budgetCashGap = calculateCashGap(allBudgetLines, launchNeeds);
  const launchNeedKpis = calculateLaunchNeedKpis(launchNeeds);
  const activeBudgetVersion = budgetVersions.find((version) => version.status === "Утверждена") ?? budgetVersions[0];
  const budgetLinesWithoutAccount = allBudgetLines.filter((line) => !line.budgetAccountId).length;
  const launchNeedGaps = {
    withoutPaymentOwner: launchNeeds.filter((item) => !item.paymentOwner || item.paymentOwner === "Не определено").length,
    withoutMonth: launchNeeds.filter((item) => !item.periodMonth).length,
    withoutBudgetLine: launchNeeds.filter((item) => !item.linkedBudgetLineId && !allBudgetLines.some((line) => line.sourceType === "launch_need" && line.sourceId === item.id)).length
  };
  const dataQuality = {
    criticalErrors: launchNeedGaps.withoutPaymentOwner + launchNeedGaps.withoutMonth + budgetLinesWithoutAccount + activeEntities.filter((item) => !item.dueDate).length + actions.filter((item) => !item.responsible.trim()).length,
    needsWithoutPaymentOwner: launchNeedGaps.withoutPaymentOwner,
    linesWithoutAccount: budgetLinesWithoutAccount,
    entitiesWithoutDueDate: activeEntities.filter((item) => !item.dueDate).length,
    actionsWithoutResponsible: actions.filter((item) => !item.responsible.trim()).length
  };
  const departmentViews = departments.map(toDepartmentReadinessView);
  const criticalDepartments = departmentViews.filter((department) => department.departmentStatus === "Критическая неготовность");
  const launchReadiness = Math.round(
    departmentViews.reduce((sum, item) => sum + item.finalReadiness, 0) / Math.max(departmentViews.length, 1)
  );
  const staffingReadiness = Math.round(
    staffing.reduce((sum, item) => sum + (item.trained / item.planned) * 100, 0) / Math.max(staffing.length, 1)
  );
  const departmentsReady = Math.round(
    departmentViews.filter((department) => department.finalReadiness >= 80).length / Math.max(departmentViews.length, 1) * 100
  );
  const clientItems = buildClientDashboardItems({ entities, launchNeeds, budgetLines, memos, actions });
  const waitingClientItems = clientItems
    .filter((item) => item.clientStatus === "Ожидает ответа")
    .sort((first, second) => new Date(first.dueDate || "2999-12-31").getTime() - new Date(second.dueDate || "2999-12-31").getTime());
  const clientResponses = clientItems
    .filter((item) => item.clientResponseAt)
    .sort((first, second) => new Date(second.clientResponseAt || "").getTime() - new Date(first.clientResponseAt || "").getTime());
  const activeScenario = launchScenarios.find((item) => item.isActive);
  const activeAgenda = meetingAgendaItems.filter((item) => item.discussionStatus !== "Закрыто").slice(0, 5);
  const reportsInProgress = weeklyReports.filter((item) => item.status !== "Закрыт").slice(0, 5);
  const projectNeedsSetup = propertySettings.realMode && (!propertySettings.setupCompleted || !propertySettings.name || !propertySettings.plannedOpeningDate || !propertySettings.ownerCustomer);
  const nextSteps = buildDashboardNextSteps({
    projectNeedsSetup,
    launchNeeds,
    allBudgetLines,
    activeEntities,
    waitingClientItems,
    meetingAgendaItems,
    dataQuality
  });

  const kpis = [
    { label: "Готовность к открытию", value: percent(launchReadiness), icon: CheckCircle2, href: "/departments" },
    { label: "Критические блокеры", value: criticalBlockers.length, icon: AlertTriangle, href: "/blockers" },
    { label: "Критические риски", value: criticalRisks.length, icon: ShieldAlert, href: "/risks" },
    { label: "Просроченные вопросы", value: overdue.length, icon: Hourglass, href: "/dashboard" },
    { label: "Решения заказчика", value: ownerAttention.length, icon: UserCheck, href: "/owner-actions" },
    { label: "Записки к отправке", value: memosToSend, icon: FileText, href: "/memos" },
    { label: "Открытые поручения", value: openActions.length, icon: CheckSquare, href: "/actions" },
    { label: "Готовность персонала", value: percent(staffingReadiness), icon: UsersRound, href: "/staffing" },
    { label: "Готовность служб", value: percent(departmentsReady), icon: CheckCircle2, href: "/departments" },
    { label: "План персонала", value: staffPlanKpis.totalHeadcount, icon: WalletCards, href: "/staff-plan" }
  ];

  const urgent = [...criticalBlockers, ...criticalRisks, ...overdue].slice(0, 4);

  return (
    <>
      <PageHeader
        title="Главная панель запуска"
        description="Сводка по срокам, блокерам, решениям заказчика / собственника, рискам и готовности служб к запуску отеля."
      />

      {projectNeedsSetup ? (
        <Card className="mb-5 border-amber-200 bg-amber-50 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-[#163126]">Завершить настройку проекта</h3>
              <p className="mt-1 text-sm text-amber-900">Заполните объект, стороны проекта и бюджетные параметры, чтобы документы, отчёты и подсказки работали как единая система.</p>
            </div>
            <Link href="/setup/project" className="inline-flex min-h-9 items-center justify-center rounded-md bg-[#163126] px-3 py-2 text-sm font-semibold text-white hover:bg-[#224233]">
              Завершить настройку проекта
            </Link>
          </div>
        </Card>
      ) : null}

      <div className="mb-5">
        <NextStepsPanel steps={nextSteps} />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Link key={kpi.label} href={kpi.href}>
              <Card className="h-full p-3 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm text-muted">{kpi.label}</p>
                    <p className="mt-1 text-2xl font-semibold">{kpi.value}</p>
                  </div>
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent-soft text-primary">
                    <Icon aria-hidden="true" />
                  </div>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>

      <Card className="mt-6 p-4">
        <h3 className="text-lg font-semibold">Быстрые действия v0.5</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {[
            { href: "/setup/launch-template", label: "Создать штаб из шаблона", icon: Wand2 },
            { href: "/go-no-go", label: "Go / No-Go", icon: ListChecks },
            { href: "/responsibility-matrix", label: "Матрица ответственности", icon: CheckSquare },
            { href: "/launch-scenarios", label: "Сценарии запуска", icon: GanttChartSquare },
            { href: "/reports", label: "Сохранённые отчёты", icon: FileArchive },
            { href: "/owner-actions", label: "Решения заказчика", icon: UserCheck },
            { href: "/upro-position", label: "Позиция UPRO GROUP", icon: ShieldAlert }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Link key={item.href} href={item.href} className="rounded-md border border-border p-3 transition hover:bg-surface-muted">
                <Icon aria-hidden="true" />
                <p className="mt-2 text-sm font-medium">{item.label}</p>
              </Link>
            );
          })}
        </div>
      </Card>

      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <Card className="p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Активный сценарий запуска</h3>
              <p className="mt-2 text-sm leading-6 text-muted">{activeScenario ? `${activeScenario.name}: ${activeScenario.description}` : "Активный сценарий не выбран."}</p>
            </div>
            <Badge tone={activeScenario ? "success" : "warning"}>{activeScenario ? activeScenario.status : "не выбран"}</Badge>
          </div>
          <Link href="/launch-scenarios" className="mt-3 inline-flex text-sm font-medium text-primary">Открыть сценарии</Link>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold">Повестка ближайшего совещания</h3>
          <div className="mt-3 grid gap-2">
            {activeAgenda.length ? activeAgenda.map((item) => <p key={item.id} className="text-sm"><span className="font-medium">{item.title}</span><span className="text-muted"> · {item.discussionStatus}</span></p>) : <p className="text-sm text-muted">Повестка пока не заполнена.</p>}
          </div>
          <Link href="/meeting" className="mt-3 inline-flex text-sm font-medium text-primary">Открыть совещание</Link>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold">Отчёты в работе</h3>
          <div className="mt-3 grid gap-2">
            {reportsInProgress.length ? reportsInProgress.map((report) => <Link key={report.id} href={`/reports/${report.id}`} className="text-sm font-medium text-primary">{report.reportNumber} · {report.reportType}</Link>) : <p className="text-sm text-muted">Нет отчётов в работе.</p>}
          </div>
          <Link href="/reports/weekly-owner-report" className="mt-3 inline-flex text-sm font-medium text-primary">Создать отчёт</Link>
        </Card>
      </div>

      <div className="mt-6 grid gap-5 2xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xl font-semibold">Приоритет штаба</h3>
            <Badge tone="warning">требует контроля</Badge>
          </div>
          {urgent.map((entity) => (
            <EntityCard key={entity.id} entityId={entity.id} />
          ))}
        </section>

        <aside className="flex flex-col gap-4">
          <OwnerRequiredBlock items={ownerRequired} />
          <ClientWaitingBlock title="Ожидает ответа заказчика" items={waitingClientItems} />
          <ClientWaitingBlock title="Последние ответы заказчика" items={clientResponses} responseMode />
          <UproPositionBlock items={uproPositionItems} />
          <BudgetDashboardBlock
            kpis={budgetKpis}
            cashGap={budgetCashGap.total}
            activeVersion={activeBudgetVersion ? `${activeBudgetVersion.versionNumber} · ${activeBudgetVersion.status}` : "Не задана"}
            managementFeeScenario={managementFeeSettings.selectedScenario}
            winterMode={winterModeSettings.selectedScenario}
            linesWithoutAccount={budgetLinesWithoutAccount}
          />
          <LaunchNeedsDashboardBlock kpis={launchNeedKpis} gaps={launchNeedGaps} />
          <DataQualityDashboardBlock stats={dataQuality} />
          <StaffPlanDashboardBlock kpis={staffPlanKpis} />
          <DashboardList title="Просроченные вопросы" items={overdue} tone="danger" />
          <DashboardList title="Требуют решения заказчика" items={ownerAttention} tone="warning" />
          <DashboardList title="Требуют служебной записки" items={memoRequired} tone="warning" />
          <DashboardList title="Критические блокеры" items={criticalBlockers} tone="danger" />
          <DashboardList title="Критические риски" items={criticalRisks} tone="danger" />
          <DashboardList title="Ближайшие сроки 7 дней" items={dueSoon} tone="neutral" icon={<CalendarClock aria-hidden="true" />} />
          <DashboardList title="Обновлено сегодня" items={updatedToday} tone="neutral" />
          <DashboardList title="Не обновлялось более 3 дней" items={staleUpdates} tone="warning" />
          <ActionDashboardBlock
            open={openActions}
            overdue={overdueActions}
            critical={criticalActions}
            owner={ownerActions}
            dueSoon={dueSoonActions}
          />
          <CriticalDepartmentsBlock items={criticalDepartments} />

          <Card className="p-4">
            <h3 className="text-lg font-semibold">Готовность служб</h3>
            <div className="mt-4 flex flex-col gap-3">
              {departmentViews.map((department) => (
                <div key={department.id} className="border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium">{department.name}</p>
                      <p className="text-sm text-muted">{department.owner}</p>
                    </div>
                    <Badge tone={department.departmentStatus === "Готово" ? "success" : department.departmentStatus === "Под риском" ? "warning" : "danger"}>
                      {department.departmentStatus}
                    </Badge>
                  </div>
                  <div className="mt-3 h-2 rounded-full bg-surface-muted">
                    <div className="h-2 rounded-full bg-primary" style={{ width: `${department.finalReadiness}%` }} />
                  </div>
                  <p className="mt-1 text-sm text-muted">{department.finalReadiness}% готовности, блокеров: {department.blockerCount}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold">Персонал</h3>
            <div className="mt-4 flex flex-col gap-3">
              {staffing.map((item) => (
                <div key={item.id} className="grid grid-cols-[1fr_auto] gap-3 border-b border-border pb-3 last:border-b-0 last:pb-0">
                  <div>
                    <p className="font-medium">{item.department}</p>
                    <p className="text-sm text-muted">Нанято {item.hired} из {item.planned}, обучено {item.trained}</p>
                  </div>
                  <Badge tone={item.trained / item.planned > 0.65 ? "success" : "warning"}>
                    {percent((item.trained / item.planned) * 100)}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </aside>
      </div>
    </>
  );
}

function buildDashboardNextSteps({
  projectNeedsSetup,
  launchNeeds,
  allBudgetLines,
  activeEntities,
  waitingClientItems,
  meetingAgendaItems,
  dataQuality
}: {
  projectNeedsSetup: boolean;
  launchNeeds: LaunchNeed[];
  allBudgetLines: BudgetLine[];
  activeEntities: LaunchEntity[];
  waitingClientItems: ClientDashboardItem[];
  meetingAgendaItems: Array<{ discussionStatus: string }>;
  dataQuality: { criticalErrors: number };
}) {
  const steps: Array<{ title: string; description: string; href: string; tone?: "neutral" | "warning" | "danger" }> = [];
  if (projectNeedsSetup) {
    steps.push({ title: "Завершить настройку проекта", description: "Заполнить объект, стороны проекта и бюджетные параметры.", href: "/setup/project", tone: "warning" });
  }
  if (!launchNeeds.length) {
    steps.push({ title: "Импортировать потребность", description: "Загрузить XLSX или создать первую позицию потребности запуска.", href: "/launch-needs/import", tone: "warning" });
  }
  if (launchNeeds.some((item) => !item.paymentOwner || item.paymentOwner === "Не определено")) {
    steps.push({ title: "Назначить плательщика", description: "Закрыть потребности без источника оплаты.", href: "/launch-needs?quick=payment", tone: "warning" });
  }
  if (launchNeeds.some((item) => !item.linkedBudgetLineId && !allBudgetLines.some((line) => line.sourceType === "launch_need" && line.sourceId === item.id))) {
    steps.push({ title: "Создать бюджетные строки", description: "Связать потребности запуска с бюджетом и cash gap.", href: "/launch-needs", tone: "warning" });
  }
  if (activeEntities.some((item) => (item.ownerActionRequired || item.ownerRequest || item.status === "Ожидает собственника") && !item.forwardedToClient)) {
    steps.push({ title: "Передать вопросы заказчику", description: "Отправить внешний контур решений в окно заказчика.", href: "/owner-actions", tone: "warning" });
  }
  if (waitingClientItems.length) {
    steps.push({ title: "Проверить окно заказчика", description: "Есть вопросы, ожидающие ответа заказчика / собственника.", href: "/client-portal", tone: "warning" });
  }
  if (!meetingAgendaItems.length) {
    steps.push({ title: "Создать совещание", description: "Добавить первый пункт повестки и подготовить протокол.", href: "/meeting", tone: "neutral" });
  }
  if (dataQuality.criticalErrors > 0) {
    steps.push({ title: "Открыть качество данных", description: "Исправить критические ошибки перед отчётом или пакетом.", href: "/data-health", tone: "danger" });
  }
  return steps.slice(0, 8);
}

type ClientDashboardItem = {
  key: string;
  typeLabel: string;
  title: string;
  dueDate?: string | null;
  amount?: number;
  status: string;
  href: string;
  clientStatus?: string | null;
  clientResponseAt?: string | null;
};

function buildClientDashboardItems({
  entities,
  launchNeeds,
  budgetLines,
  memos,
  actions
}: {
  entities: LaunchEntity[];
  launchNeeds: LaunchNeed[];
  budgetLines: BudgetLine[];
  memos: Memo[];
  actions: ActionItem[];
}): ClientDashboardItem[] {
  return [
    ...entities.map((item) => ({
      key: `launch_item-${item.id}`,
      typeLabel: "Вопрос",
      title: item.title,
      dueDate: item.dueDate,
      status: item.status,
      href: `/${entityTypeToRoute[item.type]}/${item.id}/edit`,
      clientStatus: item.clientStatus,
      clientResponseAt: item.clientResponseAt
    })),
    ...launchNeeds.map((item) => ({
      key: `launch_need-${item.id}`,
      typeLabel: "Потребность",
      title: item.needItem,
      dueDate: item.deliveryDeadline || item.periodMonth,
      amount: item.remainingNeedAmount || item.totalAmount,
      status: item.status,
      href: `/launch-needs/${item.id}`,
      clientStatus: item.clientStatus,
      clientResponseAt: item.clientResponseAt
    })),
    ...budgetLines.map((item) => ({
      key: `budget_line-${item.id}`,
      typeLabel: "Бюджет",
      title: item.itemName,
      dueDate: item.periodMonth,
      amount: item.amountWithTax,
      status: item.status,
      href: `/budget/lines/${item.id}`,
      clientStatus: item.clientStatus,
      clientResponseAt: item.clientResponseAt
    })),
    ...memos.map((item) => ({
      key: `memo-${item.id}`,
      typeLabel: "Записка",
      title: `${item.memoNumber} — ${item.title}`,
      dueDate: item.responseDueDate,
      status: item.status,
      href: `/memos/${item.id}`,
      clientStatus: item.clientStatus,
      clientResponseAt: item.clientResponseAt
    })),
    ...actions.map((item) => ({
      key: `action-${item.id}`,
      typeLabel: "Поручение",
      title: item.title,
      dueDate: item.dueDate,
      status: item.status,
      href: `/actions/${item.id}`,
      clientStatus: item.clientStatus,
      clientResponseAt: item.clientResponseAt
    }))
  ];
}

function BudgetDashboardBlock({
  kpis,
  cashGap,
  activeVersion,
  managementFeeScenario,
  winterMode,
  linesWithoutAccount
}: {
  kpis: ReturnType<typeof calculateBudgetKpis>;
  cashGap: number;
  activeVersion: string;
  managementFeeScenario: string;
  winterMode: string;
  linesWithoutAccount: number;
}) {
  const stats = [
    ["Бюджет запуска", budgetMoney(kpis.preopeningTotal)],
    ["ФОТ до открытия", budgetMoney(kpis.fotBeforeOpening)],
    ["На согласовании", kpis.pendingLines],
    ["Решения заказчика", kpis.ownerDecisionLines],
    ["Без источника оплаты", kpis.undefinedPayment],
    ["Активная версия", activeVersion],
    ["Плата УК", managementFeeScenario],
    ["Зимний режим", winterMode],
    ["Cash gap", budgetMoney(cashGap)],
    ["Без статьи бюджета", linesWithoutAccount]
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Бюджет</h3>
        <Link href="/budget" className="text-sm font-medium text-primary">Открыть</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 break-words text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function StaffPlanDashboardBlock({ kpis }: { kpis: ReturnType<typeof calculateStaffPlanKpis> }) {
  const stats = [
    ["ФОТ месяца", money(kpis.monthlyTotal)],
    ["ФОТ до открытия", money(kpis.fotBeforeOpening)],
    ["Сотрудников в плане", kpis.totalHeadcount],
    ["Критические вакансии", kpis.criticalVacancies]
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">План персонала и ФОТ</h3>
        <Link href="/staff-plan" className="text-sm font-medium text-primary">Открыть</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 break-words text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function LaunchNeedsDashboardBlock({
  kpis,
  gaps
}: {
  kpis: ReturnType<typeof calculateLaunchNeedKpis>;
  gaps: { withoutPaymentOwner: number; withoutMonth: number; withoutBudgetLine: number };
}) {
  const stats = [
    ["Общая потребность", budgetMoney(kpis.totalNeed)],
    ["Остаток потребности", budgetMoney(kpis.remaining)],
    ["Критично к открытию", kpis.critical],
    ["Без источника оплаты", kpis.undefinedPayment],
    ["На согласовании", kpis.pending],
    ["Без плательщика", gaps.withoutPaymentOwner],
    ["Без месяца", gaps.withoutMonth],
    ["Не превращено в бюджет", gaps.withoutBudgetLine]
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Потребность запуска</h3>
        <Link href="/launch-needs" className="text-sm font-medium text-primary">Открыть</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 break-words text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DataQualityDashboardBlock({
  stats
}: {
  stats: {
    criticalErrors: number;
    needsWithoutPaymentOwner: number;
    linesWithoutAccount: number;
    entitiesWithoutDueDate: number;
    actionsWithoutResponsible: number;
  };
}) {
  const items = [
    ["Критические ошибки данных", stats.criticalErrors],
    ["Потребности без плательщика", stats.needsWithoutPaymentOwner],
    ["Строки без статьи бюджета", stats.linesWithoutAccount],
    ["Вопросы без срока", stats.entitiesWithoutDueDate],
    ["Поручения без ответственного", stats.actionsWithoutResponsible]
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Качество данных</h3>
        <Link href="/data-health" className="text-sm font-medium text-primary">Открыть</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {items.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 break-words text-xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function CriticalDepartmentsBlock({ items }: { items: DepartmentReadinessView[] }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Критическая неготовность служб</h3>
        <Badge tone={items.length ? "danger" : "success"}>{items.length}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {items.length ? (
          items.map((item) => (
            <Link key={item.id} href={`/departments?department=${encodeURIComponent(item.name)}`} className="rounded-md border border-border p-3 transition hover:bg-surface-muted">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">{item.name}</p>
                  <p className="mt-1 text-xs text-muted">
                    Люди {item.people}%, оборудование {item.equipment}%, документы {item.documents}%, итог {item.finalReadiness}%.
                  </p>
                </div>
                <Badge tone="danger">критично</Badge>
              </div>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">Нет служб с критической неготовностью.</p>
        )}
      </div>
    </Card>
  );
}

function OwnerRequiredBlock({ items }: { items: LaunchEntity[] }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Что требуется от заказчика / собственника</h3>
        <Badge tone="warning">{items.length}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {items.length ? (
          items.slice(0, 6).map((item) => (
            <div key={item.id} className="rounded-md border border-border p-3">
              <div className="flex flex-wrap gap-2">
                <Badge tone={item.riskLevel === "Критический" ? "danger" : "neutral"}>{item.riskLevel}</Badge>
                <Badge>срок {formatDate(item.dueDate)}</Badge>
                {item.escalationRequired ? <Badge tone="danger">эскалация</Badge> : null}
              </div>
              <p className="mt-2 text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-sm leading-5 text-muted">{item.ownerActionRequired || item.ownerRequest || item.escalationReason || "Требуется позиция заказчика / собственника."}</p>
              <Link href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="mt-3 inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium hover:bg-surface-muted">
                Открыть
              </Link>
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">Нет вопросов, ожидающих решения заказчика / собственника.</p>
        )}
      </div>
    </Card>
  );
}

function ClientWaitingBlock({ title, items, responseMode = false }: { title: string; items: ClientDashboardItem[]; responseMode?: boolean }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Badge tone={items.length ? "warning" : "success"}>{items.length}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {items.length ? (
          items.slice(0, 6).map((item) => (
            <Link key={item.key} href={item.href} className="rounded-md border border-border p-3 transition hover:bg-surface-muted">
              <div className="flex flex-wrap gap-2">
                <Badge>{item.typeLabel}</Badge>
                <Badge tone={responseMode ? "success" : "warning"}>{item.clientStatus || "Не передано"}</Badge>
                {item.amount ? <Badge>{budgetMoney(item.amount)}</Badge> : null}
              </div>
              <p className="mt-2 line-clamp-2 text-sm font-semibold">{item.title}</p>
              <p className="mt-1 text-xs text-muted">
                {responseMode ? `Дата ответа: ${item.clientResponseAt ? formatDate(item.clientResponseAt) : "не указана"}` : `Срок: ${item.dueDate ? formatDate(item.dueDate) : "не указан"}`} · {item.status}
              </p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">{responseMode ? "Новых ответов заказчика пока нет." : "Нет вопросов, ожидающих ответа заказчика."}</p>
        )}
      </div>
    </Card>
  );
}

function UproPositionBlock({ items }: { items: LaunchEntity[] }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Позиция UPRO GROUP</h3>
        <Badge tone="danger">{items.length}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {items.length ? (
          items.slice(0, 5).map((item) => (
            <Link key={item.id} href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="rounded-md border border-border p-3 transition hover:bg-surface-muted">
              <p className="text-sm font-semibold">{item.title}</p>
              <p className="mt-1 line-clamp-3 text-sm leading-5 text-muted">{item.uproRecommendation || item.uproPosition}</p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">Нет критических вопросов с позицией UPRO GROUP.</p>
        )}
      </div>
    </Card>
  );
}

function ActionDashboardBlock({
  open,
  overdue,
  critical,
  owner,
  dueSoon
}: {
  open: ActionItem[];
  overdue: ActionItem[];
  critical: ActionItem[];
  owner: ActionItem[];
  dueSoon: ActionItem[];
}) {
  const stats = [
    ["Всего открытых", open.length],
    ["Просрочено", overdue.length],
    ["Критических", critical.length],
    ["Ожидает собственника", owner.length],
    ["Ближайшие 7 дней", dueSoon.length]
  ];

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Поручения</h3>
        <Link href="/actions" className="text-sm font-medium text-primary">Открыть</Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-md border border-border p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function DashboardList({
  title,
  items,
  tone,
  icon
}: {
  title: string;
  items: LaunchEntity[];
  tone: "neutral" | "warning" | "danger";
  icon?: React.ReactNode;
}) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Badge tone={tone}>{items.length}</Badge>
      </div>
      <div className="mt-4 flex flex-col gap-3">
        {items.length ? (
          items.slice(0, 5).map((item) => (
            <Link key={item.id} href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="rounded-md border border-border p-3 transition hover:bg-surface-muted">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
                  <p className="mt-1 text-xs text-muted">{item.section} · срок {formatDate(item.dueDate)}</p>
                </div>
                {icon ?? <StatusBadge status={item.status} />}
              </div>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">Нет вопросов в этой группе.</p>
        )}
      </div>
    </Card>
  );
}
