import { getDepartmentWeakZones, matchesDepartmentEntity, toDepartmentReadinessView } from "@/lib/departments";
import { getLaunchItemFlags } from "@/lib/status";
import type { ActionItem, DepartmentReadiness, LaunchEntity, Memo, NewMeetingMinutesInput } from "@/lib/types";
import { formatDate, percent } from "@/lib/utils";

export const MEETING_OBJECT_NAME = "Курортный отель, Судак";
export const MEETING_TARGET_OPENING_DATE = "2026-06-01";

export function getMeetingData({
  entities,
  departments,
  memos,
  actions
}: {
  entities: LaunchEntity[];
  departments: DepartmentReadiness[];
  memos: Memo[];
  actions: ActionItem[];
}) {
  const activeEntities = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const criticalBlockers = activeEntities
    .filter((item) => item.type === "blocker" && item.riskLevel === "Критический")
    .sort(sortByDueDate);
  const ownerDecisions = activeEntities
    .filter((item) => item.status === "Ожидает собственника" || (item.ownerActionRequired ?? item.ownerRequest).trim().length > 0 || item.escalationRequired)
    .sort((first, second) => sortCriticalFirst(first, second) || sortByDueDate(first, second));
  const uproPositionItems = activeEntities
    .filter((item) => ["Высокий", "Критический"].includes(item.riskLevel) && (item.uproPosition.trim().length > 0 || (item.uproRecommendation ?? "").trim().length > 0))
    .sort(sortByDueDate);
  const departmentViews = departments.map(toDepartmentReadinessView);
  const criticalDepartments = departmentViews.filter((item) => item.departmentStatus === "Критическая неготовность");
  const openMemos = memos
    .filter((memo) => memo.status === "Черновик" || memo.status === "На согласовании" || isPastDue(memo.responseDueDate))
    .sort((first, second) => new Date(first.responseDueDate).getTime() - new Date(second.responseDueDate).getTime());
  const criticalActions = actions
    .filter((action) => action.status !== "Закрыто" && action.status !== "Снято")
    .filter((action) => action.priority === "Критический" || isPastDue(action.dueDate))
    .sort((first, second) => Number(isPastDue(second.dueDate)) - Number(isPastDue(first.dueDate)) || new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime());
  const launchReadiness = Math.round(departmentViews.reduce((sum, item) => sum + item.finalReadiness, 0) / Math.max(departmentViews.length, 1));
  const openingDateIssues = activeEntities
    .filter((item) => item.openingDateImpact.trim().length > 0)
    .filter((item) => getLaunchItemFlags(item).isCritical || getLaunchItemFlags(item).isOverdue || getLaunchItemFlags(item).needsOwnerAttention)
    .sort((first, second) => sortCriticalFirst(first, second) || sortByDueDate(first, second));
  const budgetImpactItems = activeEntities
    .filter((item) => item.financialImpact.trim().length > 0 && !/не подтверждено|нет/i.test(item.financialImpact))
    .filter((item) => item.type === "budget-change" || item.riskLevel === "Критический" || getLaunchItemFlags(item).needsOwnerAttention)
    .sort((first, second) => sortCriticalFirst(first, second) || sortByDueDate(first, second));
  const totalOpenCritical =
    criticalBlockers.length +
    activeEntities.filter((item) => item.riskLevel === "Критический").length +
    criticalDepartments.length +
    criticalActions.length;
  const overallConclusion = getOverallConclusion({
    launchReadiness,
    criticalBlockers: criticalBlockers.length,
    criticalDepartments: criticalDepartments.length,
    ownerDecisions: ownerDecisions.length,
    totalOpenCritical,
    hasData: Boolean(entities.length || departments.length)
  });

  return {
    activeEntities,
    criticalBlockers,
    ownerDecisions,
    uproPositionItems,
    criticalDepartments,
    openMemos,
    criticalActions,
    openingDateIssues,
    budgetImpactItems,
    departmentViews,
    launchReadiness,
    overallConclusion,
    currentStatus: overallConclusion === "Открытие возможно" ? "Контролируемый запуск" : overallConclusion
  };
}

export function buildMeetingMinutesInput(data: ReturnType<typeof getMeetingData>): NewMeetingMinutesInput {
  const today = new Date().toISOString().slice(0, 10);
  const statusDirections = [
    data.criticalBlockers.length ? "критические блокеры" : "",
    data.criticalDepartments.length ? "готовность служб" : "",
    data.ownerDecisions.length ? "решения заказчика / собственника" : "",
    data.openMemos.length ? "служебные записки" : "",
    data.criticalActions.length ? "критические и просроченные поручения" : ""
  ].filter(Boolean).join(", ") || "ключевые направления запуска";
  const ownerDecisions = formatList(
    data.ownerDecisions,
    (item) => `${item.title}. Просим подтвердить: ${item.ownerActionRequired || item.ownerRequest || item.escalationReason || "управленческое решение"}. Срок принятия решения: ${formatDate(item.dueDate)}.`
  );
  const uproPosition = formatList(
    data.uproPositionItems,
    (item) => `${item.title}. Позиция UPRO GROUP: ${item.uproPosition}. Рекомендация: ${item.uproRecommendation || "предлагаем согласовать решение на штабе запуска"}.`
  );
  const openingDateIssues = formatList(
    data.openingDateIssues,
    (item) => `${item.title}. Влияние: ${item.openingDateImpact}. Срок: ${formatDate(item.dueDate)}.`
  );
  const budgetImpactItems = formatList(
    data.budgetImpactItems,
    (item) => `${item.title}. Финансовое влияние: ${item.financialImpact}. Требуется: ${item.ownerActionRequired || item.ownerRequest || "подтвердить управленческую позицию"}.`
  );

  return {
    meetingDate: today,
    title: `Протокол совещания по запуску от ${formatDate(today)}`,
    status: "Черновик",
    summary: [
      "Краткий управленческий вывод UPRO GROUP.",
      `UPRO GROUP фиксирует, что на дату совещания запуск объекта находится ${data.overallConclusion.toLowerCase()} по следующим направлениям: ${statusDirections}. Для сохранения плановой даты открытия требуется принятие решений по вопросам, указанным в разделе 'Решения заказчика / собственника'.`,
      `Объект: ${MEETING_OBJECT_NAME}. Плановая дата открытия: ${formatDate(MEETING_TARGET_OPENING_DATE)}. Готовность к открытию: ${percent(data.launchReadiness)}.`
    ].join("\n"),
    decisions: ownerDecisions,
    ownerDecisions,
    uproPosition,
    actionItems: formatList(
      data.criticalActions,
      (item) => `${item.title}. Ответственный: ${item.responsible}. Срок исполнения: ${formatDate(item.dueDate)}. Статус: ${item.status}.`
    ),
    risks: [
      "Критические блокеры:",
      formatList(data.criticalBlockers, (item) => `${item.title}. Раздел: ${item.section}. Статус: ${item.status}.`),
      "",
      "Критическая неготовность служб:",
      formatList(data.criticalDepartments, (item) => `${item.name}. Готовность: ${percent(item.finalReadiness)}. Слабые зоны: ${getWeakZoneLabels(item).join(", ") || "не указаны"}.`),
      "",
      "Вопросы, влияющие на дату открытия:",
      openingDateIssues,
      "",
      "Вопросы, влияющие на бюджет запуска:",
      budgetImpactItems,
      "",
      "Открытые служебные записки:",
      formatList(data.openMemos, (memo) => `${memo.memoNumber}: ${memo.title}. Статус: ${memo.status}. Срок ответа: ${formatDate(memo.responseDueDate)}.`)
    ].join("\n"),
    nextSteps: [
      data.criticalBlockers.length ? "UPRO GROUP предлагает подтвердить план закрытия критических блокеров до следующего штаба либо согласовать резервный сценарий запуска." : "",
      data.criticalDepartments.length ? "UPRO GROUP считает необходимым подтвердить план доведения критически неготовых служб до минимального уровня запуска." : "",
      data.ownerDecisions.length ? "Просим заказчика / собственника принять решения по вопросам, влияющим на график, бюджет и формат запуска." : "",
      data.openMemos.length ? "Предлагаем согласовать и направить открытые служебные записки адресатам." : "",
      data.criticalActions.length ? "Необходимо обеспечить контроль критических и просроченных поручений до следующего совещания." : ""
    ].filter(Boolean).join("\n"),
    memoIds: data.openMemos.map((memo) => memo.id),
    actionItemIds: data.criticalActions.map((action) => action.id)
  };
}

export function meetingMinutesToText(minutes: {
  minuteNumber?: string;
  title: string;
  meetingDate: string;
  summary: string;
  decisions: string;
  actionItems: string;
  risks: string;
  nextSteps: string;
  status: string;
  sentAt?: string | null;
  closedAt?: string | null;
  approvedBy?: string | null;
  ownerDecisions?: string | null;
  uproPosition?: string | null;
}) {
  return [
    `${minutes.minuteNumber ? `Протокол ${minutes.minuteNumber}` : "Протокол совещания"}`,
    minutes.title,
    `Дата совещания: ${formatDate(minutes.meetingDate)}`,
    `Статус: ${minutes.status}`,
    minutes.approvedBy ? `Утверждающий: ${minutes.approvedBy}` : "",
    minutes.sentAt ? `Направлен: ${formatDate(minutes.sentAt)}` : "",
    minutes.closedAt ? `Закрыт: ${formatDate(minutes.closedAt)}` : "",
    "",
    "1. Краткий управленческий вывод UPRO GROUP",
    minutes.summary,
    "",
    "2. Решения, необходимые от заказчика / собственника",
    minutes.ownerDecisions || minutes.decisions,
    "",
    "3. Вопросы, влияющие на дату открытия",
    extractRisksSection(minutes.risks, "Вопросы, влияющие на дату открытия") || "Вопросы, влияющие на дату открытия, не выделены отдельным блоком.",
    "",
    "4. Вопросы, влияющие на бюджет запуска",
    extractRisksSection(minutes.risks, "Вопросы, влияющие на бюджет запуска") || "Вопросы, влияющие на бюджет запуска, не выделены отдельным блоком.",
    "",
    "5. Позиция UPRO GROUP",
    minutes.uproPosition || "Позиция UPRO GROUP не зафиксирована отдельным блоком.",
    "",
    "6. Поручения",
    minutes.actionItems,
    "",
    "7. Прочие риски и блокеры",
    minutes.risks,
    "",
    "8. Следующие шаги",
    minutes.nextSteps
  ].filter((line) => line !== "").join("\n");
}

export function getCriticalQuestionCountForDepartment(items: LaunchEntity[], departmentName: string) {
  return items.filter((item) => matchesDepartmentEntity(item, departmentName) && item.riskLevel === "Критический" && item.status !== "Закрыто" && item.status !== "Снято").length;
}

export function getWeakZoneLabels(item: Parameters<typeof getDepartmentWeakZones>[0]) {
  return getDepartmentWeakZones(item).map((zone) => `${zone.label} ${zone.value}%`);
}

function getOverallConclusion({
  launchReadiness,
  criticalBlockers,
  criticalDepartments,
  ownerDecisions,
  totalOpenCritical,
  hasData
}: {
  launchReadiness: number;
  criticalBlockers: number;
  criticalDepartments: number;
  ownerDecisions: number;
  totalOpenCritical: number;
  hasData: boolean;
}) {
  if (!hasData) {
    return "Недостаточно данных";
  }

  if (criticalBlockers >= 2 || criticalDepartments >= 2 || totalOpenCritical >= 8) {
    return "Открытие не рекомендуется";
  }

  if (criticalBlockers || criticalDepartments) {
    return "Открытие возможно только в формате soft opening";
  }

  if (launchReadiness < 75 || ownerDecisions) {
    return "Открытие под риском";
  }

  return "Открытие возможно";
}

function sortCriticalFirst(first: LaunchEntity, second: LaunchEntity) {
  return Number(second.riskLevel === "Критический") - Number(first.riskLevel === "Критический");
}

function sortByDueDate(first: Pick<LaunchEntity, "dueDate">, second: Pick<LaunchEntity, "dueDate">) {
  return new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime();
}

function isPastDue(date: string) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(date) < today;
}

function formatList<T>(items: T[], render: (item: T) => string) {
  return items.length ? items.map((item) => `- ${render(item)}`).join("\n") : "- Нет вопросов для фиксации.";
}

function extractRisksSection(text: string, title: string) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.replace(":", "") === title);
  if (start === -1) {
    return "";
  }

  const next = lines.findIndex((line, index) => index > start && line.endsWith(":"));
  return lines.slice(start + 1, next === -1 ? undefined : next).join("\n").trim();
}
