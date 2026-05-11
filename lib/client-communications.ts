import { money } from "@/lib/budget";
import type { ActionItem, BudgetLine, ClientForwardingFields, Communication, LaunchEntity, LaunchNeed, LaunchScenario, MeetingAgendaItem, Memo, NewCommunicationInput, WeeklyReport } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export type ClientSourceType = "launch_item" | "launch_need" | "budget_line" | "memo" | "action_item" | "launch_scenario" | "weekly_report" | "meeting_agenda";

export const defaultClientFields: ClientForwardingFields = {
  forwardedToClient: false,
  clientForwardedAt: null,
  clientForwardedBy: null,
  clientStatus: "Не передано",
  clientResponse: "",
  clientResponseAt: null
};

export function withClientFields<T extends object>(item: T & Partial<ClientForwardingFields>): T & ClientForwardingFields {
  return {
    ...defaultClientFields,
    ...item,
    forwardedToClient: item.forwardedToClient ?? false,
    clientStatus: item.clientStatus ?? (item.forwardedToClient ? "Ожидает ответа" : "Не передано")
  };
}

export function buildClientCommunication(input: NewCommunicationInput, timestamp: string): Communication {
  return {
    id: `communication-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    sourceType: input.sourceType ?? null,
    sourceId: input.sourceId ?? null,
    recipientType: input.recipientType || "Заказчик",
    recipientName: input.recipientName ?? "",
    recipientEmail: input.recipientEmail ?? "",
    subject: input.subject,
    body: input.body,
    channel: input.channel,
    status: input.status,
    sentAt: input.sentAt ?? null,
    responseReceived: input.responseReceived ?? false,
    responseText: input.responseText ?? "",
    responseAt: input.responseAt ?? null,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function communicationDraftForSource({
  sourceType,
  source,
  recipientName,
  recipientEmail
}: {
  sourceType: ClientSourceType;
  source: LaunchEntity | LaunchNeed | BudgetLine | Memo | ActionItem | LaunchScenario | WeeklyReport | MeetingAgendaItem;
  recipientName?: string;
  recipientEmail?: string;
}): NewCommunicationInput {
  return {
    sourceType,
    sourceId: source.id,
    recipientType: "Заказчик",
    recipientName: recipientName || "Заказчик / собственник",
    recipientEmail: recipientEmail || "",
    channel: "Email",
    status: "Черновик",
    sentAt: null,
    responseReceived: false,
    responseText: "",
    responseAt: null,
    subject: getClientSubject(sourceType, source),
    body: getClientBody(sourceType, source)
  };
}

function getClientSubject(sourceType: ClientSourceType, source: LaunchEntity | LaunchNeed | BudgetLine | Memo | ActionItem | LaunchScenario | WeeklyReport | MeetingAgendaItem) {
  if (sourceType === "memo") {
    const memo = source as Memo;
    return `${memo.memoNumber}: ${memo.title}`;
  }
  if (sourceType === "budget_line") {
    return `Согласование бюджетной строки: ${(source as BudgetLine).itemName}`;
  }
  if (sourceType === "launch_need") {
    return `Согласование потребности запуска: ${(source as LaunchNeed).needItem}`;
  }
  if (sourceType === "launch_scenario") {
    return `Согласование сценария запуска: ${(source as LaunchScenario).name}`;
  }
  if (sourceType === "weekly_report") {
    const report = source as WeeklyReport;
    return `${report.reportNumber}: ${report.title}`;
  }
  if (sourceType === "meeting_agenda") {
    return `Вопрос повестки совещания: ${(source as MeetingAgendaItem).title}`;
  }
  return `Вопрос запуска: ${(source as LaunchEntity | ActionItem).title}`;
}

function getClientBody(sourceType: ClientSourceType, source: LaunchEntity | LaunchNeed | BudgetLine | Memo | ActionItem | LaunchScenario | WeeklyReport | MeetingAgendaItem) {
  if (sourceType === "launch_item") {
    const item = source as LaunchEntity;
    return [
      `Просим рассмотреть вопрос запуска: ${item.title}.`,
      `Что требуется решить: ${item.ownerActionRequired || item.ownerRequest || "подтвердить управленческое решение"}.`,
      `Срок: ${formatDate(item.dueDate)}.`,
      `Финансовое влияние: ${item.financialImpact || "не указано"}.`,
      `Позиция UPRO GROUP: ${item.uproPosition || "требуется согласование позиции"}.`
    ].join("\n");
  }

  if (sourceType === "launch_need") {
    const item = source as LaunchNeed;
    return [
      `Просим согласовать потребность запуска: ${item.needItem}.`,
      `Служба: ${item.departmentName || "не указана"}.`,
      `Сумма к согласованию: ${money(item.remainingNeedAmount || item.totalAmount)}.`,
      `Месяц: ${item.periodMonth ? formatDate(item.periodMonth) : item.needPeriod || "не указан"}.`,
      `Плательщик: ${item.paymentOwner || "не определён"}.`,
      "Позиция UPRO GROUP: позицию необходимо закрыть до запуска объекта или зафиксировать перенос после открытия."
    ].join("\n");
  }

  if (sourceType === "budget_line") {
    const line = source as BudgetLine;
    return [
      `Просим согласовать бюджетную строку: ${line.itemName}.`,
      `Тип бюджета: ${line.budgetType}. Месяц: ${formatDate(line.periodMonth)}.`,
      `Сумма: ${money(line.amountWithTax)}. Источник оплаты: ${line.paymentOwner}.`,
      `Комментарий: ${line.comment || "не указан"}.`,
      "Позиция UPRO GROUP: строка должна быть согласована или отклонена до фиксации графика финансирования запуска."
    ].join("\n");
  }

  if (sourceType === "memo") {
    const memo = source as Memo;
    return [
      `Направляем служебную записку ${memo.memoNumber}: ${memo.title}.`,
      `Что требуется решить: ${memo.ownerRequest}.`,
      `Срок принятия решения: ${formatDate(memo.decisionDeadline)}.`,
      `Финансовое влияние: ${memo.financialImpact}.`,
      `Позиция UPRO GROUP: ${memo.uproPosition}.`
    ].join("\n");
  }

  if (sourceType === "launch_scenario") {
    const scenario = source as LaunchScenario;
    return [
      `Просим рассмотреть сценарий запуска: ${scenario.name}.`,
      `Условия применения: ${scenario.conditions}.`,
      `Финансовое влияние: ${scenario.financialImpact}.`,
      `Риски: ${scenario.risks}.`,
      "Позиция UPRO GROUP: сценарий должен быть согласован до фиксации финального решения Go / No-Go."
    ].join("\n");
  }

  if (sourceType === "weekly_report") {
    const report = source as WeeklyReport;
    return [
      `Направляем отчёт: ${report.title}.`,
      `Период: ${formatDate(report.periodStart)} — ${formatDate(report.periodEnd)}.`,
      `Статус: ${report.status}.`,
      `Краткий вывод UPRO GROUP: ${report.summary}.`,
      `Номер документа: ${report.reportNumber}.`
    ].join("\n");
  }

  if (sourceType === "meeting_agenda") {
    const item = source as MeetingAgendaItem;
    return [
      `Просим рассмотреть вопрос повестки совещания: ${item.title}.`,
      `Описание: ${item.description || "не указано"}.`,
      `Решение / позиция по итогам обсуждения: ${item.decisionText || "требуется подтвердить"}.`,
      `Срок: ${item.dueDate ? formatDate(item.dueDate) : "не указан"}.`,
      `Ответственный: ${item.responsible || "не указан"}.`,
      "Позиция UPRO GROUP: вопрос должен быть закрыт в рамках протокола совещания или передан заказчику / собственнику для решения."
    ].join("\n");
  }

  const action = source as ActionItem;
  return [
    `Просим выполнить / подтвердить поручение: ${action.title}.`,
    `Описание: ${action.description}.`,
    `Срок: ${formatDate(action.dueDate)}.`,
    `Влияние на дату открытия: ${action.openingDateImpact || "не указано"}.`,
    `Комментарий: ${action.comment || "нет комментария"}.`
  ].join("\n");
}
