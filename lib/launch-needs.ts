import type { ActionItem, BudgetLine, LaunchEntity, LaunchNeed, Memo, NewLaunchNeedInput } from "@/lib/types";
import { monthStart, money } from "@/lib/budget";

const now = "2026-05-10T09:00:00.000Z";

export const seedLaunchNeeds: LaunchNeed[] = [
  need("launch-need-it-kkt", "IT", null, "IT / связь / системы", "Кассовое оборудование и ИТС", 1, "комплект", 1320000, "2026-06-01", "Бюджет запуска", "Не определено", 0, 0, "На согласовании", "Критический", true, false, "ИТ-директор", "Собственник", true, "Не определён источник оплаты касс и ИТС."),
  need("launch-need-hk-linen", "Служба уборки номерного фонда", null, "OS&E", "Дополнительный запас белья", 1, "комплект", 1850000, "2026-06-01", "OS&E / FF&E", "Собственник", 0, 500000, "На согласовании", "Высокий", true, false, "Руководитель HK", "Собственник", true, "Без запаса белья невозможно открыть весь номерной фонд."),
  need("launch-need-fb-smallware", "Служба питания", "Основной ресторан", "F&B", "Мелкий инвентарь кухни и ресторана", 1, "партия", 940000, "2026-06-01", "Бюджет запуска", "Объект", 0, 0, "Черновик", "Высокий", true, false, "Шеф-повар", "Генеральный менеджер", false, ""),
  need("launch-need-print", "Продажи и бронирования", null, "Полиграфия", "Навигация, меню и гостевые материалы", 1, "комплект", 360000, "2026-06-01", "Бюджет запуска", "УК", 0, 0, "Черновик", "Средний", false, true, "Маркетинг", "UPRO GROUP", false, "Можно частично перенести после soft opening."),
  need("launch-need-spa-consumables", "SPA и wellness", "SPA", "SPA", "Расходные материалы SPA", 1, "партия", 780000, "2026-07-01", "Операционный бюджет", "Объект", 0, 0, "На согласовании", "Средний", false, true, "Руководитель SPA", "Генеральный менеджер", true, "Зависит от сценария запуска SPA."),
  need("launch-need-med", "Медкабинет", null, "Медкабинет", "Оборудование медкабинета", 1, "комплект", 1450000, "2026-06-01", "CapEx", "Собственник", 0, 0, "На согласовании", "Высокий", true, false, "Администрация", "Собственник", true, "Требуется решение по составу оборудования."),
  need("launch-need-marketing", "Продажи и бронирования", null, "Маркетинг", "Стартовая рекламная кампания", 1, "кампания", 650000, "2026-05-01", "Бюджет запуска", "УК", 200000, 200000, "Утверждено", "Средний", false, true, "Коммерческий отдел", "UPRO GROUP", false, ""),
  need("launch-need-beach", "Пляж и досуг", "Пляж", "Пляж", "Спасательный пост и оборудование пляжа", 1, "комплект", 1020000, "2026-07-01", "Операционный бюджет", "Собственник", 0, 0, "На согласовании", "Критический", true, false, "Руководитель пляжа", "Собственник", true, "Влияет на безопасность гостей."),
  need("launch-need-uniform", "HR / персонал", null, "Форма персонала", "Форма линейного персонала", 1, "комплект", 1500000, "2026-06-01", "Бюджет запуска", "Собственник", 0, 0, "Черновик", "Высокий", true, false, "HR", "Собственник", false, ""),
  need("launch-need-engineering-tools", "Инженерная служба", null, "Инструмент", "Дежурный инструмент инженерной службы", 1, "комплект", 420000, "2026-05-01", "Бюджет запуска", "Объект", 0, 0, "Заказано", "Средний", true, false, "Главный инженер", "Генеральный менеджер", false, "")
];

export function parseNumber(value: unknown) {
  return parseNumericValue(value);
}

export function parseMoney(value: unknown) {
  return parseNumericValue(value);
}

export function calculateLaunchNeedTotal(quantity: unknown, unitPrice: unknown, totalAmountInput: unknown) {
  const qty = parseNumber(quantity);
  const price = parseMoney(unitPrice);

  if (qty > 0 && price > 0) {
    return qty * price;
  }

  return parseMoney(totalAmountInput);
}

export function calculateLaunchNeedRemaining(totalAmount: unknown, paidAmount: unknown) {
  return Math.max(parseMoney(totalAmount) - parseMoney(paidAmount), 0);
}

export function launchNeedInput(input: NewLaunchNeedInput, timestamp: string): LaunchNeed {
  const totalAmount = calculateLaunchNeedTotal(input.quantity, input.unitPrice, input.totalAmount);
  const paidAmount = parseMoney(input.paidAmount);
  const issuedAmount = parseMoney(input.issuedAmount);
  const remainingNeedAmount = calculateLaunchNeedRemaining(totalAmount, paidAmount);

  return {
    id: `launch-need-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    createdAt: timestamp,
    updatedAt: timestamp,
    ...input,
    totalAmount,
    paidAmount,
    issuedAmount,
    remainingNeedAmount
  };
}

export function normalizeLaunchNeed(input: LaunchNeed): LaunchNeed {
  const totalAmount = calculateLaunchNeedTotal(input.quantity, input.unitPrice, input.totalAmount);
  const paidAmount = parseMoney(input.paidAmount);
  const issuedAmount = parseMoney(input.issuedAmount);
  const remainingNeedAmount = calculateLaunchNeedRemaining(totalAmount, paidAmount);
  return { ...input, totalAmount, paidAmount, issuedAmount, remainingNeedAmount };
}

export function calculateLaunchNeedKpis(needs: LaunchNeed[]) {
  const active = needs.filter((needItem) => !["Отклонено", "Отложено"].includes(needItem.status));
  const currentMonth = new Date().toISOString().slice(0, 7);

  return {
    totalNeed: active.reduce((total, item) => total + item.totalAmount, 0),
    paid: active.reduce((total, item) => total + item.paidAmount, 0),
    remaining: active.reduce((total, item) => total + item.remainingNeedAmount, 0),
    critical: active.filter((item) => item.criticalForOpening).length,
    deferred: needs.filter((item) => item.canBeDeferred).length,
    undefinedPayment: active.filter((item) => item.paymentOwner === "Не определено").length,
    pending: active.filter((item) => item.status === "На согласовании").length,
    currentMonthNeed: active
      .filter((item) => (item.periodMonth ?? "").startsWith(currentMonth))
      .reduce((total, item) => total + item.remainingNeedAmount, 0)
  };
}

export function calculateLaunchNeedsCashGap(needs: LaunchNeed[]) {
  const relevant = needs.filter(
    (item) =>
      (item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено") &&
      !["Отклонено", "Отложено"].includes(item.status) &&
      item.remainingNeedAmount > 0
  );
  const amountFor = (month: string) => relevant.filter((item) => item.periodMonth === month).reduce((total, item) => total + item.remainingNeedAmount, 0);

  return {
    total: relevant.reduce((total, item) => total + item.remainingNeedAmount, 0),
    byMonth: ["2026-05-01", "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"].map((month) => ({
      month,
      amount: amountFor(month)
    }))
  };
}

export function buildBudgetLineFromLaunchNeed(launchNeed: LaunchNeed, timestamp: string): BudgetLine {
  const amountWithTax = launchNeed.remainingNeedAmount || launchNeed.totalAmount;
  return {
    id: `budget-line-need-${launchNeed.id}-${Date.now()}`,
    propertyId: launchNeed.propertyId,
    scenarioId: "budget-scenario-base",
    budgetAccountId: null,
    budgetVersionId: "budget-version-current",
    sourceType: "launch_need",
    sourceId: launchNeed.id,
    periodMonth: launchNeed.periodMonth || monthStart(new Date().toISOString()),
    budgetType: (launchNeed.budgetType || "Бюджет запуска") as BudgetLine["budgetType"],
    departmentName: launchNeed.departmentName || null,
    outletName: launchNeed.outletName || null,
    category: launchNeed.needCategory || launchNeed.needGroup || "Потребность запуска",
    itemName: launchNeed.needItem,
    amountWithoutTax: amountWithTax,
    taxAmount: 0,
    amountWithTax,
    paymentOwner: (launchNeed.paymentOwner || "Не определено") as BudgetLine["paymentOwner"],
    status: launchNeed.ownerDecisionRequired ? "На согласовании" : "Черновик",
    ownerDecisionRequired: launchNeed.ownerDecisionRequired,
    comment: launchNeed.comment || "Создано из раздела “Потребность запуска”.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function buildLaunchItemFromNeed(launchNeed: LaunchNeed, timestamp: string): LaunchEntity {
  const ownerActionRequired = launchNeed.paymentOwner === "Собственник" || launchNeed.paymentOwner === "Не определено"
    ? "Подтвердить источник оплаты, сумму и срок финансирования потребности запуска."
    : "";

  return {
    id: `need-item-${crypto.randomUUID()}`,
    type: "procurement",
    object: "Курортный отель, Судак",
    section: launchNeed.departmentName || "Потребность запуска",
    departmentName: launchNeed.departmentName || null,
    title: `Потребность запуска: ${launchNeed.needItem}`,
    description: `Позиция: ${launchNeed.needItem}. Служба: ${launchNeed.departmentName || "не указана"}. Месяц: ${launchNeed.periodMonth || launchNeed.needPeriod || "не указан"}. Сумма: ${money(launchNeed.totalAmount)}. Остаток потребности: ${money(launchNeed.remainingNeedAmount)}.`,
    status: launchNeed.ownerDecisionRequired ? "Ожидает собственника" : "В работе",
    riskLevel: launchNeed.criticalForOpening ? "Высокий" : "Средний",
    openingDateImpact: launchNeed.criticalForOpening ? "Позиция критична для открытия и может повлиять на запуск службы к плановой дате." : "Позиция влияет на качество подготовки службы к запуску.",
    financialImpact: `Общая сумма: ${money(launchNeed.totalAmount)}. Остаток потребности: ${money(launchNeed.remainingNeedAmount)}. Оплачено: ${money(launchNeed.paidAmount)}.`,
    operationalRisks: "Риск задержки закупки, поставки или готовности службы к открытию.",
    owner: launchNeed.responsible || "UPRO GROUP",
    coOwner: launchNeed.approver || "Генеральный менеджер",
    dueDate: launchNeed.deliveryDeadline || launchNeed.periodMonth || new Date().toISOString().slice(0, 10),
    ownerRequest: ownerActionRequired,
    ownerActionRequired,
    todayStatus: "",
    todayUpdate: "",
    nextStep: "",
    lastUpdatedBy: "",
    lastStatusUpdateAt: "",
    ownerDecision: "",
    ownerDecisionDate: "",
    ownerDecisionComment: "",
    uproPosition: "UPRO GROUP считает необходимым нормализовать потребность запуска в бюджетную строку, cash gap и решение заказчика / собственника до даты открытия.",
    uproRecommendation: "Предлагаем подтвердить приоритет, источник оплаты и срок исполнения по данной позиции.",
    escalationRequired: launchNeed.criticalForOpening,
    escalationReason: launchNeed.criticalForOpening ? "Позиция критична для открытия." : "",
    memoRequired: launchNeed.ownerDecisionRequired || launchNeed.criticalForOpening,
    needsMemo: launchNeed.ownerDecisionRequired || launchNeed.criticalForOpening,
    memoStatus: launchNeed.ownerDecisionRequired || launchNeed.criticalForOpening ? "Нужна" : "Не требуется",
    comments: [],
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function buildMemoFromLaunchNeed(launchNeed: LaunchNeed, memoNumber: string): Memo {
  const timestamp = new Date().toISOString();
  const deadline = addDays(timestamp, 3);
  return {
    id: `memo-need-${launchNeed.id}-${Date.now()}`,
    memoNumber,
    sourceId: launchNeed.id,
    sourceType: "launch_need",
    object: "Курортный отель, Судак",
    recipient: "Заказчик / собственник",
    sender: "UPRO GROUP",
    type: launchNeed.criticalForOpening ? "О критическом блокере открытия" : "О бюджетном изменении",
    title: `${memoNumber} — ${launchNeed.departmentName || launchNeed.needCategory || "Потребность запуска"} — О согласовании потребности запуска: ${launchNeed.needItem}`,
    status: "Создана",
    essence: `UPRO GROUP фиксирует необходимость согласования потребности запуска “${launchNeed.needItem}”.`,
    currentState: `Служба: ${launchNeed.departmentName || "не указана"}. Позиция: ${launchNeed.needItem}. Месяц: ${launchNeed.periodMonth || launchNeed.needPeriod || "не указан"}. Статус: ${launchNeed.status}.`,
    openingDateImpact: launchNeed.criticalForOpening ? "Позиция критична к открытию и влияет на возможность запуска службы к плановой дате." : "Позиция влияет на полноту подготовки объекта и может быть учтена в сценарии запуска.",
    financialImpact: `Сумма: ${money(launchNeed.totalAmount)}. Оплачено: ${money(launchNeed.paidAmount)}. Остаток: ${money(launchNeed.remainingNeedAmount)}. Плательщик: ${launchNeed.paymentOwner || "Не определено"}.`,
    operationalRisks: "При отсутствии решения возможны задержка заказа, поставки, комплектации или снижение качества запуска службы.",
    uproPosition: "UPRO GROUP считает необходимым зафиксировать сумму, плательщика, срок поставки и управленческое решение по данной потребности.",
    uproProposal: "Предлагаем согласовать потребность, источник оплаты и срок финансирования либо перенести позицию после открытия с фиксацией операционного риска.",
    ownerRequest: launchNeed.paymentOwner === "Собственник" || launchNeed.paymentOwner === "Не определено" || launchNeed.ownerDecisionRequired
      ? "Просим подтвердить источник оплаты, согласование суммы и срок принятия решения."
      : "Просим принять к сведению статус потребности и подтвердить отсутствие дополнительных решений заказчика / собственника.",
    ownerDecision: "",
    decisionDeadline: deadline,
    responseDueDate: deadline,
    attachments: "Карточка потребности запуска, бюджетная строка при наличии, исходный файл импорта при наличии.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function buildActionFromLaunchNeed(launchNeed: LaunchNeed): ActionItem {
  const timestamp = new Date().toISOString();
  return {
    id: `action-need-${launchNeed.id}-${Date.now()}`,
    propertyId: launchNeed.propertyId,
    sourceType: "launch_need",
    sourceId: launchNeed.id,
    title: `Закрыть потребность запуска: ${launchNeed.needItem}`,
    description: `Согласовать и закрыть потребность “${launchNeed.needItem}” на сумму ${money(launchNeed.remainingNeedAmount || launchNeed.totalAmount)}.`,
    responsible: launchNeed.responsible || launchNeed.paymentOwner || "UPRO GROUP",
    coResponsible: launchNeed.approver || "Генеральный менеджер",
    dueDate: launchNeed.deliveryDeadline || addDays(timestamp, 3),
    status: launchNeed.ownerDecisionRequired ? "Ожидает собственника" : "Новое",
    priority: launchNeed.priority,
    openingDateImpact: launchNeed.criticalForOpening ? "Позиция критична для открытия." : "Позиция влияет на подготовку запуска.",
    comment: launchNeed.comment || "Создано из карточки потребности запуска.",
    createdAt: timestamp,
    updatedAt: timestamp,
    closedAt: null
  };
}

function need(
  id: string,
  departmentName: string,
  outletName: string | null,
  needCategory: string,
  needItem: string,
  quantity: number,
  unit: string,
  totalAmount: number,
  periodMonth: string,
  budgetType: LaunchNeed["budgetType"],
  paymentOwner: LaunchNeed["paymentOwner"],
  issuedAmount: number,
  paidAmount: number,
  status: LaunchNeed["status"],
  priority: LaunchNeed["priority"],
  criticalForOpening: boolean,
  canBeDeferred: boolean,
  responsible: string,
  approver: string,
  ownerDecisionRequired: boolean,
  comment: string
): LaunchNeed {
  const calculatedTotal = calculateLaunchNeedTotal(quantity, totalAmount / quantity, totalAmount);
  const normalizedIssuedAmount = parseMoney(issuedAmount);
  const normalizedPaidAmount = parseMoney(paidAmount);
  return {
    id,
    propertyId: "demo-sudak",
    sourceFile: "pilot-launch-needs.xlsx",
    sourceSheet: "Потребность",
    sourceRowNumber: null,
    departmentName,
    subdepartmentName: null,
    outletName,
    needGroup: "Потребность запуска",
    needCategory,
    needItem,
    quantity,
    unit,
    unitPrice: calculatedTotal / quantity,
    totalAmount: calculatedTotal,
    periodMonth,
    needPeriod: periodMonth,
    budgetType,
    paymentOwner,
    issuedAmount: normalizedIssuedAmount,
    paidAmount: normalizedPaidAmount,
    remainingNeedAmount: calculateLaunchNeedRemaining(calculatedTotal, normalizedPaidAmount),
    status,
    priority,
    criticalForOpening,
    canBeDeferred,
    responsible,
    approver,
    ownerDecisionRequired,
    linkedBudgetLineId: null,
    linkedLaunchItemId: null,
    linkedMemoId: null,
    linkedActionItemId: null,
    deliveryDeadline: periodMonth,
    productionTime: "",
    deliveryTime: "",
    comment,
    createdAt: now,
    updatedAt: now
  };
}

function parseNumericValue(value: unknown) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }

  const raw = String(value ?? "").trim();
  if (!raw) {
    return 0;
  }

  const match = raw.replace(/\u00a0/g, " ").match(/-?[\d\s.,]+/);
  if (!match) {
    return 0;
  }

  const normalized = normalizeNumericToken(match[0]);
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function normalizeNumericToken(value: string) {
  const token = value.replace(/[\s\u00a0]/g, "");
  const commaCount = (token.match(/,/g) ?? []).length;
  const dotCount = (token.match(/\./g) ?? []).length;

  if (commaCount && dotCount) {
    return normalizeMixedSeparators(token);
  }

  if (commaCount) {
    return normalizeSingleSeparator(token, ",");
  }

  if (dotCount) {
    return normalizeSingleSeparator(token, ".");
  }

  return token.replace(/[^\d-]/g, "");
}

function normalizeMixedSeparators(token: string) {
  const lastComma = token.lastIndexOf(",");
  const lastDot = token.lastIndexOf(".");
  const decimalSeparator = lastComma > lastDot ? "," : ".";
  const thousandsSeparator = decimalSeparator === "," ? "." : ",";
  const fraction = token.slice(token.lastIndexOf(decimalSeparator) + 1);

  if (fraction.length > 0 && fraction.length <= 2) {
    return token
      .replace(new RegExp(`\\${thousandsSeparator}`, "g"), "")
      .replace(decimalSeparator, ".")
      .replace(/[^\d.-]/g, "");
  }

  return token.replace(/[^\d-]/g, "");
}

function normalizeSingleSeparator(token: string, separator: "," | ".") {
  const parts = token.split(separator);

  if (parts.length === 2) {
    const [integer, fraction] = parts;
    if (fraction.length === 3 && integer.replace("-", "").length <= 3) {
      return `${integer}${fraction}`.replace(/[^\d-]/g, "");
    }
    if (fraction.length > 0 && fraction.length <= 2) {
      return `${integer}.${fraction}`.replace(/[^\d.-]/g, "");
    }
    return `${integer}${fraction}`.replace(/[^\d-]/g, "");
  }

  const last = parts.at(-1) ?? "";
  if (last.length > 0 && last.length <= 2) {
    return `${parts.slice(0, -1).join("")}.${last}`.replace(/[^\d.-]/g, "");
  }

  return parts.join("").replace(/[^\d-]/g, "");
}

function addDays(value: string, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}
