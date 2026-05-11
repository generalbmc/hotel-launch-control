import { MEETING_OBJECT_NAME, getWeakZoneLabels, meetingMinutesToText } from "@/lib/meeting";
import { seedBrandSettings, seedPropertySettings } from "@/lib/app-settings";
import { calculateBudgetKpis, calculateCashGap, money } from "@/lib/budget";
import type { ActionItem, BudgetLine, DepartmentReadiness, DocumentSettings, LaunchEntity, LaunchNeed, LaunchScenario, MeetingAgendaItem, MeetingMinutes, Memo, ResponsibilityItem, WeeklyReport } from "@/lib/types";
import { toDepartmentReadinessView } from "@/lib/departments";
import { formatDate } from "@/lib/utils";

type DocxParagraph = {
  text: string;
  heading?: boolean;
};

const defaultDocumentSettings: DocumentSettings = {
  property: seedPropertySettings,
  brand: seedBrandSettings
};

function docContext(settings: DocumentSettings = defaultDocumentSettings) {
  return {
    objectName: settings.property.name,
    owner: settings.property.ownerCustomer,
    company: settings.brand.companyName,
    signature: settings.brand.documentSignature || `Подготовлено ${settings.brand.companyName}`,
    contact: [settings.brand.contactPerson, settings.brand.position, settings.brand.email, settings.brand.phone].filter(Boolean).join(" · ")
  };
}

export async function downloadDocx(filename: string, paragraphs: DocxParagraph[]) {
  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import("docx");
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: paragraphs.map((item) =>
          new Paragraph({
            heading: item.heading ? HeadingLevel.HEADING_2 : undefined,
            spacing: { after: item.heading ? 180 : 120 },
            children: [new TextRun({ text: item.text, bold: item.heading })]
          })
        )
      }
    ]
  });
  const blob = await Packer.toBlob(doc);
  downloadBlob(filename, blob);
}

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function memoToDocxParagraphs(memo: Memo, displayTitle = memo.title, settings?: DocumentSettings): DocxParagraph[] {
  const ctx = docContext(settings);
  return [
    { text: `Служебная записка ${memo.memoNumber}`, heading: true },
    { text: `Дата: ${formatDate(memo.createdAt)}` },
    { text: `Объект: ${ctx.objectName || memo.object}` },
    { text: `Номер документа: ${memo.memoNumber}` },
    { text: `Статус документа: ${memo.status}` },
    { text: ctx.signature },
    { text: `Контакт: ${ctx.contact || ctx.company}` },
    { text: "" },
    { text: `Кому: ${memo.recipient || ctx.owner}` },
    { text: `От кого: ${memo.sender || ctx.company}` },
    { text: `Тема: ${displayTitle}` },
    { text: "" },
    { text: "1. Основание для записки", heading: true },
    { text: memo.essence },
    { text: "2. Текущее состояние вопроса", heading: true },
    { text: memo.currentState },
    { text: "3. Влияние на дату открытия", heading: true },
    { text: memo.openingDateImpact },
    { text: "4. Финансовое влияние", heading: true },
    { text: memo.financialImpact },
    { text: "5. Операционные риски", heading: true },
    { text: memo.operationalRisks },
    { text: "6. Позиция UPRO GROUP", heading: true },
    { text: memo.uproPosition },
    { text: "7. Предложение UPRO GROUP", heading: true },
    { text: memo.uproProposal },
    { text: "8. Что требуется от заказчика / собственника", heading: true },
    { text: memo.ownerRequest },
    { text: "9. Срок принятия решения", heading: true },
    { text: formatDate(memo.decisionDeadline) },
    { text: "10. Приложения", heading: true },
    { text: memo.attachments },
    { text: "Решение заказчика / собственника", heading: true },
    { text: memo.ownerDecision || "Ответ пока не получен." }
  ];
}

export function weeklyReportToDocxParagraphs(reportText: string, settings?: DocumentSettings): DocxParagraph[] {
  const ctx = docContext(settings);
  const lines = reportText.split("\n");
  const reportNumber = findLineValue(lines, "Номер отчёта") || "не указан";
  const status = findLineValue(lines, "Статус") || "Черновик";
  const object = findLineValue(lines, "Объект") || ctx.objectName;

  const header: DocxParagraph[] = [
    { text: "Еженедельный отчёт заказчику / собственнику", heading: true },
    { text: `Дата: ${formatDate(new Date().toISOString())}` },
    { text: `Объект: ${object}` },
    { text: `Номер документа: ${reportNumber}` },
    { text: `Статус документа: ${status}` },
    { text: ctx.signature },
    { text: `Контакт: ${ctx.contact || ctx.company}` },
    { text: "" }
  ];
  const body = lines.map((item) => ({
    text: item || " ",
    heading: /^\d+\./.test(item) || item === "Еженедельный отчёт заказчику / собственнику"
  }));

  return [...header, ...body];
}

export function actionToDocxParagraphs(action: ActionItem): DocxParagraph[] {
  return [
    { text: `Поручение: ${action.title}`, heading: true },
    { text: `Ответственный: ${action.responsible}` },
    { text: `Соисполнитель: ${action.coResponsible}` },
    { text: `Срок: ${formatDate(action.dueDate)}` },
    { text: `Статус: ${action.status}` },
    { text: `Приоритет: ${action.priority}` },
    { text: "Описание", heading: true },
    { text: action.description },
    { text: "Влияние на дату открытия", heading: true },
    { text: action.openingDateImpact },
    { text: "Комментарий", heading: true },
    { text: action.comment || "Нет комментария." }
  ];
}

export function budgetLineToDocxParagraphs(line: BudgetLine, settings?: DocumentSettings): DocxParagraph[] {
  const ctx = docContext(settings);
  return [
    { text: `Карточка бюджетной строки: ${line.itemName}`, heading: true },
    { text: `Дата: ${formatDate(new Date().toISOString())}` },
    { text: `Объект: ${ctx.objectName}` },
    { text: `Статус документа: ${line.status}` },
    { text: ctx.signature },
    { text: "" },
    { text: "Основные параметры", heading: true },
    { text: `Месяц: ${formatDate(line.periodMonth)}` },
    { text: `Тип бюджета: ${line.budgetType}` },
    { text: `Департамент: ${line.departmentName || "не указан"}` },
    { text: `Аутлет: ${line.outletName || "не указан"}` },
    { text: `Категория: ${line.category}` },
    { text: `Статья: ${line.itemName}` },
    { text: "Суммы", heading: true },
    { text: `Сумма без налогов: ${money(line.amountWithoutTax)}` },
    { text: `Налог / начисления: ${money(line.taxAmount)}` },
    { text: `Сумма с налогами: ${money(line.amountWithTax)}` },
    { text: "Согласование", heading: true },
    { text: `Кто оплачивает: ${line.paymentOwner}` },
    { text: `Статус: ${line.status}` },
    { text: `Требуется решение заказчика / собственника: ${line.ownerDecisionRequired ? "да" : "нет"}` },
    { text: `Источник: ${line.sourceType || "не указан"}` },
    { text: "Комментарий", heading: true },
    { text: line.comment || "Комментарий не указан." }
  ];
}

export function budgetPackageToDocxParagraphs(lines: BudgetLine[], settings?: DocumentSettings): DocxParagraph[] {
  const ctx = docContext(settings);
  const kpis = calculateBudgetKpis(lines);
  const cashGap = calculateCashGap(lines);
  const pending = lines.filter((line) => line.status === "На согласовании");
  const undefinedPayment = lines.filter((line) => line.paymentOwner === "Не определено");
  const ownerDecisions = lines.filter((line) => line.ownerDecisionRequired || line.paymentOwner === "Не определено");

  return [
    { text: "Бюджетный пакет заказчика / собственника", heading: true },
    { text: `Дата: ${formatDate(new Date().toISOString())}` },
    { text: `Объект: ${ctx.objectName}` },
    { text: `Номер документа: БП-${new Date().getFullYear()}` },
    { text: "Статус документа: Черновик" },
    { text: ctx.signature },
    { text: "" },
    { text: "Краткий вывод UPRO GROUP", heading: true },
    { text: `${ctx.company} фиксирует, что бюджет запуска составляет ${money(kpis.preopeningTotal)}, ФОТ до открытия — ${money(kpis.fotBeforeOpening)}. Потребность в финансировании по строкам заказчика / собственника и строкам без источника оплаты составляет ${money(cashGap.total)}.` },
    { text: "Бюджет запуска", heading: true },
    { text: `Итого: ${money(kpis.preopeningTotal)}. ФОТ до открытия: ${money(kpis.fotBeforeOpening)}.` },
    { text: "Операционный бюджет", heading: true },
    { text: `Июль: ${money(kpis.operationalJuly)}. Июль-декабрь: ${money(kpis.operationalJulDec)}.` },
    { text: "Строки на согласовании", heading: true },
    ...listOrEmpty(pending, (line) => `${line.itemName}: ${money(line.amountWithTax)}. Источник оплаты: ${line.paymentOwner}.`),
    { text: "Строки без источника оплаты", heading: true },
    ...listOrEmpty(undefinedPayment, (line) => `${line.itemName}: ${money(line.amountWithTax)}. Месяц: ${formatDate(line.periodMonth)}.`),
    { text: "Решения заказчика / собственника", heading: true },
    ...listOrEmpty(ownerDecisions, (line) => `${line.itemName}: требуется решение по сумме ${money(line.amountWithTax)} и источнику оплаты ${line.paymentOwner}.`),
    { text: "Cash gap", heading: true },
    { text: `Всего: ${money(cashGap.total)}. Май: ${money(cashGap.may)}. Июнь: ${money(cashGap.june)}. Июль: ${money(cashGap.july)}. Август-декабрь: ${money(cashGap.augustDecember)}.` },
    { text: "Рекомендации UPRO GROUP", heading: true },
    { text: "Предлагаем в приоритетном порядке утвердить строки на согласовании, определить источник оплаты по незакрытым строкам и закрепить график финансирования запуска до ближайшего штаба." }
  ];
}

export function meetingMinutesToDocxParagraphs(minutes: MeetingMinutes, settings?: DocumentSettings): DocxParagraph[] {
  const ctx = docContext(settings);
  return [
    { text: `Протокол совещания ${minutes.minuteNumber}`, heading: true },
    { text: `Дата: ${formatDate(minutes.meetingDate)}` },
    { text: `Объект: ${ctx.objectName}` },
    { text: `Номер документа: ${minutes.minuteNumber}` },
    { text: `Статус документа: ${minutes.status}` },
    { text: ctx.signature },
    { text: "" },
    ...meetingMinutesToText(minutes).split("\n")
  ].map((line) => typeof line === "string" ? ({
    text: line || " ",
    heading: /^\d+\./.test(line) || line === minutes.title || line.startsWith("Протокол ")
  }) : line);
}

export function meetingPackageToDocxParagraphs({
  minutes,
  departments,
  criticalBlockers,
  ownerDecisions,
  memos,
  actions,
  launchNeeds = [],
  budgetLines = [],
  settings
}: {
  minutes: MeetingMinutes;
  departments: DepartmentReadiness[];
  criticalBlockers: LaunchEntity[];
  ownerDecisions: LaunchEntity[];
  memos: Memo[];
  actions: ActionItem[];
  launchNeeds?: LaunchNeed[];
  budgetLines?: BudgetLine[];
  settings?: DocumentSettings;
}): DocxParagraph[] {
  const ctx = docContext(settings);
  const departmentViews = departments.map(toDepartmentReadinessView);
  const criticalDepartments = departmentViews.filter((item) => item.departmentStatus === "Критическая неготовность");
  const averageReadiness = Math.round(departmentViews.reduce((sum, item) => sum + item.finalReadiness, 0) / Math.max(departmentViews.length, 1));

  return [
    ...meetingMinutesToDocxParagraphs(minutes, settings),
    { text: "Пакет совещания", heading: true },
    { text: `Дата: ${formatDate(new Date().toISOString())}` },
    { text: `Объект: ${ctx.objectName || MEETING_OBJECT_NAME}` },
    { text: `Номер документа: пакет к протоколу ${minutes.minuteNumber}` },
    { text: `Статус документа: ${minutes.status}` },
    { text: ctx.signature },
    { text: `Протокол: ${minutes.minuteNumber}` },
    { text: "" },
    { text: "Карта запуска кратко", heading: true },
    { text: `Средняя готовность служб: ${averageReadiness}%. Критически неготовых служб: ${criticalDepartments.length}.` },
    ...criticalDepartments.flatMap((item) => [
      { text: `${item.name}: ${item.finalReadiness}%`, heading: true },
      { text: `Слабые зоны: ${getWeakZoneLabels(item).join(", ") || "нет слабых зон ниже 70%"}.` }
    ]),
    { text: "Критические блокеры", heading: true },
    ...listOrEmpty(criticalBlockers, (item) => `${item.title}. Раздел: ${item.section}. Срок: ${formatDate(item.dueDate)}. Ответственный: ${item.owner}.`),
    { text: "Решения заказчика", heading: true },
    ...listOrEmpty(ownerDecisions, (item) => `${item.title}. Требуется: ${item.ownerActionRequired || item.ownerRequest || item.escalationReason || "решение не указано"}.`),
    { text: "Связанные служебные записки", heading: true },
    ...listOrEmpty(memos, (memo) => `${memo.memoNumber}: ${memo.title}. Статус: ${memo.status}. Срок ответа: ${formatDate(memo.responseDueDate)}.`),
    { text: "Связанные поручения", heading: true },
    ...listOrEmpty(actions, (action) => `${action.title}. Ответственный: ${action.responsible}. Срок: ${formatDate(action.dueDate)}. Статус: ${action.status}.`),
    { text: "Потребность запуска", heading: true },
    ...listOrEmpty(launchNeeds.slice(0, 15), (item) => `${item.needItem}. Служба: ${item.departmentName || "не указана"}. Остаток: ${money(item.remainingNeedAmount)}. Плательщик: ${item.paymentOwner || "не определён"}.`),
    { text: "Бюджетные строки", heading: true },
    ...listOrEmpty(budgetLines.filter((line) => line.status === "На согласовании").slice(0, 15), (line) => `${line.itemName}. Сумма: ${money(line.amountWithTax)}. Статус: ${line.status}.`)
  ];
}

export function ownerPackageToDocxParagraphs({
  entities,
  departments,
  memos,
  actions,
  budgetLines,
  launchNeeds,
  launchScenarios = [],
  meetingMinutes = [],
  weeklyReports = [],
  meetingAgendaItems = [],
  responsibilityItems = [],
  settings
}: {
  entities: LaunchEntity[];
  departments: DepartmentReadiness[];
  memos: Memo[];
  actions: ActionItem[];
  budgetLines: BudgetLine[];
  launchNeeds: LaunchNeed[];
  launchScenarios?: LaunchScenario[];
  meetingMinutes?: MeetingMinutes[];
  weeklyReports?: WeeklyReport[];
  meetingAgendaItems?: MeetingAgendaItem[];
  responsibilityItems?: ResponsibilityItem[];
  settings?: DocumentSettings;
}): DocxParagraph[] {
  const ctx = docContext(settings);
  const active = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const criticalBlockers = active.filter((item) => item.type === "blocker" && item.riskLevel === "Критический");
  const ownerDecisions = active.filter((item) => item.status === "Ожидает собственника" || (item.ownerActionRequired ?? item.ownerRequest).trim());
  const uproPositions = active.filter((item) => item.riskLevel === "Критический" && (item.uproPosition || item.uproRecommendation));
  const departmentViews = departments.map(toDepartmentReadinessView);
  const criticalDepartments = departmentViews.filter((item) => item.departmentStatus === "Критическая неготовность");
  const kpis = calculateBudgetKpis(budgetLines);
  const cashGap = calculateCashGap(budgetLines, launchNeeds);
  const criticalNeeds = launchNeeds.filter((item) => item.criticalForOpening || item.paymentOwner === "Не определено");
  const openActions = actions.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const activeScenario = launchScenarios.find((item) => item.isActive);

  return [
    { text: "Пакет руководителя открытия", heading: true },
    { text: `Дата: ${formatDate(new Date().toISOString())}` },
    { text: `Объект: ${ctx.objectName}` },
    { text: `Номер документа: ПРО-${new Date().getFullYear()}` },
    { text: `Заказчик / собственник: ${ctx.owner}` },
    { text: "Статус документа: Черновик" },
    { text: ctx.signature },
    { text: `Контакт: ${ctx.contact || ctx.company}` },
    { text: "Краткий вывод UPRO GROUP", heading: true },
    { text: `${ctx.company} фиксирует, что для сохранения плановой даты открытия требуется закрыть критические блокеры, определить решения заказчика / собственника, подтвердить cash gap и зафиксировать приоритеты потребности запуска.` },
    { text: "Карта запуска", heading: true },
    { text: `Критически неготовых служб: ${criticalDepartments.length}. Средняя готовность служб: ${Math.round(departmentViews.reduce((sum, item) => sum + item.finalReadiness, 0) / Math.max(departmentViews.length, 1))}%.` },
    { text: "Активный сценарий запуска", heading: true },
    { text: activeScenario ? `${activeScenario.name}. ${activeScenario.description}. Финансовое влияние: ${activeScenario.financialImpact}.` : "Активный сценарий запуска не выбран." },
    { text: "Протоколы и отчёты", heading: true },
    ...listOrEmpty(meetingMinutes.slice(0, 10), (item) => `${item.minuteNumber}: ${item.title}. Статус: ${item.status}.`),
    ...listOrEmpty(weeklyReports.slice(0, 10), (item) => `${item.reportNumber}: ${item.reportType}. Статус: ${item.status}.`),
    { text: "Повестка совещания", heading: true },
    ...listOrEmpty(meetingAgendaItems.slice(0, 15), (item) => `${item.title}. Статус: ${item.discussionStatus}. Решение: ${item.decisionText || "не зафиксировано"}.`),
    { text: "Матрица ответственности", heading: true },
    ...listOrEmpty(responsibilityItems.slice(0, 15), (item) => `${item.direction}: ${item.question}. Ответственный: ${item.responsible || "не указан"}.`),
    { text: "Решения заказчика", heading: true },
    ...listOrEmpty(ownerDecisions.slice(0, 20), (item) => `${item.title}. Требуется: ${item.ownerActionRequired || item.ownerRequest || "решение не указано"}.`),
    { text: "Позиция UPRO GROUP", heading: true },
    ...listOrEmpty(uproPositions.slice(0, 15), (item) => `${item.title}. ${item.uproRecommendation || item.uproPosition}`),
    { text: "Критические блокеры", heading: true },
    ...listOrEmpty(criticalBlockers, (item) => `${item.title}. Срок: ${formatDate(item.dueDate)}. Ответственный: ${item.owner}.`),
    { text: "Критическая неготовность служб", heading: true },
    ...listOrEmpty(criticalDepartments, (item) => `${item.name}: ${item.finalReadiness}%. Слабые зоны: ${getWeakZoneLabels(item).join(", ") || "нет"}.`),
    { text: "Потребность запуска", heading: true },
    ...listOrEmpty(criticalNeeds.slice(0, 20), (item) => `${item.needItem}. Остаток: ${money(item.remainingNeedAmount)}. Плательщик: ${item.paymentOwner || "не определён"}.`),
    { text: "Cash gap", heading: true },
    { text: `Всего: ${money(cashGap.total)}. Май: ${money(cashGap.may)}. Июнь: ${money(cashGap.june)}. Июль: ${money(cashGap.july)}.` },
    { text: "Бюджет запуска", heading: true },
    { text: `Итого: ${money(kpis.preopeningTotal)}. ФОТ до открытия: ${money(kpis.fotBeforeOpening)}.` },
    { text: "Служебные записки", heading: true },
    ...listOrEmpty(memos.slice(0, 20), (memo) => `${memo.memoNumber}: ${memo.title}. Статус: ${memo.status}. Срок ответа: ${formatDate(memo.responseDueDate)}.`),
    { text: "Поручения", heading: true },
    ...listOrEmpty(openActions.slice(0, 20), (action) => `${action.title}. Ответственный: ${action.responsible || "не указан"}. Срок: ${formatDate(action.dueDate)}.`),
    { text: "Следующие шаги", heading: true },
    { text: "1. Подтвердить решения заказчика / собственника по критическим вопросам. 2. Закрепить источники финансирования по cash gap. 3. Назначить ответственных и сроки по незакрытым поручениям. 4. Обновить пакет к следующему штабу запуска." }
  ];
}

function listOrEmpty<T>(items: T[], render: (item: T) => string): DocxParagraph[] {
  return items.length ? items.map((item) => ({ text: render(item) })) : [{ text: "Нет данных для включения в пакет." }];
}

function findLineValue(lines: string[], label: string) {
  const line = lines.find((item) => item.startsWith(`${label}:`));
  return line?.replace(`${label}:`, "").trim();
}
