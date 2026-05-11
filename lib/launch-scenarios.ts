import type { ActionItem, LaunchScenario, Memo, NewLaunchScenarioInput } from "@/lib/types";

export const seedLaunchScenarios: LaunchScenario[] = [
  {
    id: "launch-scenario-base",
    propertyId: "demo-sudak",
    name: "Базовый запуск",
    description: "Открытие объекта в заявленную дату с полным набором ключевых служб.",
    conditions: "Нет критических открытых вопросов, документы закрыты, персонал и номерной фонд готовы.",
    advantages: "Максимальная выручка, прозрачная коммуникация, минимальные компенсации.",
    risks: "Высокая нагрузка на операционную команду в первые дни.",
    financialImpact: "Плановая выручка без существенных потерь.",
    customerDecisionRequired: true,
    status: "Черновик",
    isActive: false,
    forwardedToClient: false,
    clientForwardedAt: null,
    clientForwardedBy: null,
    clientStatus: "Не передано",
    clientResponse: "",
    clientResponseAt: null,
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-01T09:00:00.000Z"
  },
  {
    id: "launch-scenario-soft-opening",
    propertyId: "demo-sudak",
    name: "Soft opening",
    description: "Мягкий запуск с ограниченной загрузкой и контролируемым гостевым потоком.",
    conditions: "Есть риски, но базовая безопасность, размещение и сервис обеспечены.",
    advantages: "Команда тестирует процессы до массового потока, ниже репутационный риск.",
    risks: "Ниже выручка, требуется аккуратная коммуникация с гостями.",
    financialImpact: "Частичная выручка, возможны скидки и комплименты.",
    customerDecisionRequired: true,
    status: "Активный",
    isActive: true,
    forwardedToClient: false,
    clientForwardedAt: null,
    clientForwardedBy: null,
    clientStatus: "Не передано",
    clientResponse: "",
    clientResponseAt: null,
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-01T09:00:00.000Z"
  },
  {
    id: "launch-scenario-delay",
    propertyId: "demo-sudak",
    name: "Перенос открытия",
    description: "Официальный сдвиг даты запуска до закрытия критических условий.",
    conditions: "Открыты критические блокеры по безопасности, документам или эксплуатации.",
    advantages: "Снижает риск аварийного старта и репутационного удара.",
    risks: "Возвраты, переносы бронирований, потеря выручки и маркетингового эффекта.",
    financialImpact: "Потери выручки и возможные компенсации.",
    customerDecisionRequired: true,
    status: "Черновик",
    isActive: false,
    forwardedToClient: false,
    clientForwardedAt: null,
    clientForwardedBy: null,
    clientStatus: "Не передано",
    clientResponse: "",
    clientResponseAt: null,
    createdAt: "2026-05-01T09:00:00.000Z",
    updatedAt: "2026-05-01T09:00:00.000Z"
  }
];

export function launchScenarioInput(input: NewLaunchScenarioInput, timestamp: string): LaunchScenario {
  return {
    ...input,
    id: `launch-scenario-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    linkedActionItemId: null,
    linkedMemoId: null,
    forwardedToClient: false,
    clientForwardedAt: null,
    clientForwardedBy: null,
    clientStatus: "Не передано",
    clientResponse: "",
    clientResponseAt: null,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function buildMemoFromLaunchScenario(scenario: LaunchScenario, memoNumber: string): Memo {
  const timestamp = new Date().toISOString();
  return {
    id: `memo-scenario-${scenario.id}-${Date.now()}`,
    memoNumber,
    sourceId: scenario.id,
    sourceType: "launch_scenario",
    object: "Курортный отель, Судак",
    recipient: "Заказчик / собственник",
    sender: "UPRO GROUP",
    type: "О необходимости решения собственника",
    title: `О согласовании сценария запуска: ${scenario.name}`,
    status: "Черновик",
    essence: `UPRO GROUP фиксирует необходимость согласовать сценарий запуска "${scenario.name}".`,
    currentState: scenario.description,
    openingDateImpact: scenario.conditions,
    financialImpact: scenario.financialImpact,
    operationalRisks: scenario.risks,
    uproPosition: "UPRO GROUP считает необходимым зафиксировать выбранный сценарий до принятия решения Go / No-Go.",
    uproProposal: `Предлагаем рассмотреть сценарий "${scenario.name}" и подтвердить условия его применения.`,
    ownerRequest: "Просим подтвердить выбранный сценарий запуска либо указать альтернативные ограничения.",
    ownerDecision: "",
    decisionDeadline: addDays(timestamp, 3),
    responseDueDate: addDays(timestamp, 3),
    attachments: "Карта запуска, перечень критических вопросов, бюджет запуска.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function buildActionFromLaunchScenario(scenario: LaunchScenario): ActionItem {
  const timestamp = new Date().toISOString();
  return {
    id: `action-scenario-${scenario.id}-${Date.now()}`,
    propertyId: "demo-sudak",
    sourceType: "launch_scenario",
    sourceId: scenario.id,
    title: `Согласовать сценарий запуска: ${scenario.name}`,
    description: scenario.conditions,
    responsible: "Заказчик / собственник",
    coResponsible: "UPRO GROUP",
    dueDate: addDays(timestamp, 3),
    status: "Ожидает собственника",
    priority: scenario.customerDecisionRequired ? "Высокий" : "Средний",
    openingDateImpact: "Выбранный сценарий запуска влияет на дату открытия, ограничения продаж и коммуникацию с гостями.",
    comment: scenario.financialImpact,
    createdAt: timestamp,
    updatedAt: timestamp,
    closedAt: null
  };
}

function addDays(date: string, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
}
