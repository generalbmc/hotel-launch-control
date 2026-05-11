import type {
  ActionItem,
  BudgetAccount,
  BudgetAssumption,
  BudgetLineAction,
  BudgetLineMemo,
  BudgetLine,
  BudgetScenario,
  BudgetVersion,
  LaunchEntity,
  LaunchNeed,
  ManagementFeeSettings,
  Memo,
  NewBudgetAssumptionInput,
  NewBudgetLineInput,
  NewBudgetScenarioInput,
  NewBudgetVersionInput,
  Outlet,
  StaffPlanPosition,
  WinterModeSettings
} from "@/lib/types";
import { calculateMonthlyFot, calculateMonthlyTax, months2026 } from "@/lib/staff-plan";

const now = "2026-05-10T09:00:00.000Z";
const baseScenarioId = "budget-scenario-base";
const baseVersionId = "budget-version-current";

export const seedBudgetAccounts: BudgetAccount[] = [
  account("REV.ROOMS", "Выручка номерного фонда", null, "Выручка", null, false, true, false, false, true, "Revenue", "Rooms revenue", 10),
  account("REV.FB", "Выручка F&B", null, "Выручка", "Служба питания", false, true, false, false, true, "Revenue", "F&B revenue", 20),
  account("REV.SPA", "Выручка SPA", null, "Выручка", "SPA и wellness", false, true, false, false, true, "Revenue", "SPA revenue", 30),
  account("REV.BEACH", "Выручка пляжа / активностей", null, "Выручка", "Пляж и досуг", false, true, false, false, true, "Revenue", "Beach / activities revenue", 40),
  account("PAYROLL.SALARY", "ФОТ", null, "Персонал", "HR / персонал", true, true, false, true, false, "Payroll", "Payroll", 100),
  account("PAYROLL.TAX", "Налоги на ФОТ", "PAYROLL.SALARY", "Персонал", "HR / персонал", true, true, false, true, false, "Payroll", "Payroll taxes", 110),
  account("OPEX.LAUNDRY", "Прачечная", null, "Операционные расходы", "Служба уборки номерного фонда", false, true, false, false, false, "Opex", "Laundry", 200),
  account("OPEX.UTILITIES", "Коммунальные расходы", null, "Операционные расходы", "Инженерная служба", false, true, false, false, false, "Opex", "Utilities", 210),
  account("OPEX.IT", "IT / связь / системы", null, "IT", "IT", true, true, false, false, false, "Opex", "IT / systems", 220),
  account("OPEX.SECURITY", "Охрана", null, "Операционные расходы", "Служба безопасности", false, true, false, false, false, "Opex", "Security", 230),
  account("OPEX.SANITARY", "ТКО / клининг / санитария", null, "Операционные расходы", "Housekeeping", true, true, false, false, false, "Opex", "Waste / cleaning / sanitary", 240),
  account("OSE", "Закупки OS&E", null, "Закупки", null, true, false, false, false, false, "Pre-opening", "OS&E", 300),
  account("FFE", "Закупки FF&E", null, "Закупки", null, true, false, true, false, false, "CapEx", "FF&E", 310),
  account("PRE.UNIFORM", "Форма персонала", null, "Pre-opening", "HR / персонал", true, false, false, false, false, "Pre-opening", "Uniform", 400),
  account("PRE.MED", "Медосмотры", null, "Pre-opening", "HR / персонал", true, false, false, false, false, "Pre-opening", "Medical checks", 410),
  account("PRE.ACCOMMODATION", "Проживание персонала", null, "Pre-opening", "HR / персонал", true, false, false, false, false, "Pre-opening", "Staff accommodation", 420),
  account("PRE.MEALS", "Питание персонала", null, "Pre-opening", "HR / персонал", true, false, false, false, false, "Pre-opening", "Staff meals", 430),
  account("PRE.TRAINING", "Обучение персонала", null, "Pre-opening", "HR / персонал", true, false, false, false, false, "Pre-opening", "Training", 440),
  account("S&M.MARKETING", "Реклама и продвижение", null, "Продажи", "Продажи и бронирования", true, true, false, false, false, "Sales & Marketing", "Marketing", 500),
  account("MGMT.FEE", "Плата УК", null, "Управление", null, false, true, false, false, false, "Management Fee", "Management fee", 600),
  account("CAPEX", "CapEx", null, "CapEx", null, true, false, true, false, false, "CapEx", "CapEx", 700),
  account("PRE.OTHER", "Прочие расходы запуска", null, "Pre-opening", null, true, false, false, false, false, "Pre-opening", "Other pre-opening", 900),
  account("OPEX.OTHER", "Прочие операционные расходы", null, "Операционные расходы", null, false, true, false, false, false, "Opex", "Other opex", 910)
];

export const seedBudgetScenarios: BudgetScenario[] = [
  scenario(baseScenarioId, "Base: открытие 01.07", "Базовый сценарий запуска с открытием 1 июля и умеренным ramp-up.", "2026-07-01", "Умеренный ramp-up", "Фикс + % от выручки", null, "В работе"),
  scenario("budget-scenario-conservative", "Conservative: слабый ramp-up 01.07", "Открытие 1 июля при осторожном темпе загрузки и усиленном контроле расходов.", "2026-07-01", "Слабый ramp-up", "Фикс + сниженный %", null, "Черновик"),
  scenario("budget-scenario-aggressive", "Aggressive: сильные продажи 01.07", "Открытие 1 июля при активном коммерческом сценарии и ускоренном наборе персонала.", "2026-07-01", "Сильные продажи", "Фикс + % от GOP", null, "Черновик"),
  scenario("budget-scenario-stress", "Stress: старт 01.08", "Стресс-сценарий переноса открытия на 1 августа с удержанием части расходов запуска.", "2026-08-01", "Поздний старт", "Минимальный фикс", null, "На согласовании"),
  scenario("budget-scenario-winter", "Зима оптимизированная", "Оптимизация зимнего режима с сокращённым составом служб и аутлетов.", "2026-07-01", "Сезон + низкая зима", "Фикс + KPI", "Сокращённый график служб, закрытие части аутлетов", "Черновик"),
  scenario("budget-scenario-season", "Только сезон + консервация", "Запуск только на высокий сезон с последующей консервацией объекта.", "2026-07-01", "Только сезон", "Сезонный фикс", "Консервация после сезона", "Черновик")
];

export const seedBudgetVersions: BudgetVersion[] = [
  {
    id: baseVersionId,
    propertyId: "demo-sudak",
    versionNumber: "БЮД-2026-001",
    name: "Рабочая версия бюджета запуска",
    description: "Текущая рабочая версия для недельного пилота и переноса в финмодель.",
    status: "Черновик",
    createdBy: "UPRO GROUP",
    approvedBy: "",
    approvedAt: null,
    createdAt: now,
    updatedAt: now
  }
];

export const seedBudgetAssumptions: BudgetAssumption[] = [
  assumption("2026-07-01", 18500000, 24800000, 6200000, 42, 9800),
  assumption("2026-08-01", 24600000, 33100000, 9100000, 58, 10600),
  assumption("2026-09-01", 19800000, 26700000, 6800000, 46, 10100),
  assumption("2026-10-01", 11200000, 15300000, 2100000, 29, 8700),
  assumption("2026-11-01", 7600000, 10400000, -900000, 21, 7900),
  assumption("2026-12-01", 8900000, 12600000, 300000, 24, 8300)
];

export const seedManagementFeeSettings: ManagementFeeSettings = {
  selectedScenario: "7,5% от выручки",
  comment: "Для пилота требуется выбрать методику платы УК до утверждения операционного бюджета.",
  ownerDecisionRequired: true
};

export const seedWinterModeSettings: WinterModeSettings = {
  selectedScenario: "Оптимизированная работа",
  description: "Работа ключевых служб и части аутлетов при контроле ФОТ, коммунальных расходов и загрузки.",
  payrollImpact: "Сокращение сменности части служб, сезонный состав не продлевается.",
  utilitiesImpact: "Оптимизация отопления и закрытие части площадей при сохранении безопасности объекта.",
  revenueImpact: "Снижение выручки вне высокого сезона, фокус на группы и долгосрочное проживание.",
  risks: "Риск снижения гостевого опыта при избыточном сокращении служб.",
  ownerDecisionRequired: true
};

export const seedBudgetLines: BudgetLine[] = [
  line("budget-line-med", "2026-05-01", "Бюджет запуска", "Персонал", null, "Медосмотры", "Медосмотры персонала", 420000, 0, "Собственник", "На согласовании", true, "Нужно подтвердить порядок оплаты медосмотров до выхода сотрудников."),
  line("budget-line-accommodation", "2026-05-01", "Бюджет запуска", "Персонал", null, "Проживание персонала", "Временное проживание иногородних сотрудников", 780000, 0, "Собственник", "На согласовании", true, "Pre-opening май-июнь требует решения по источнику оплаты."),
  line("budget-line-meals", "2026-06-01", "Бюджет запуска", "Персонал", null, "Питание персонала", "Питание команды запуска", 530000, 0, "Объект", "Черновик", false, ""),
  line("budget-line-training", "2026-05-01", "Бюджет запуска", "Персонал", null, "Обучение", "Обучение стандартам сервиса до открытия", 650000, 0, "УК", "На согласовании", true, "Требуется подтвердить лимит обучения и ответственного за программу."),
  line("budget-line-uniform", "2026-06-01", "Бюджет запуска", "Персонал", null, "Форма", "Форма линейного персонала", 1250000, 250000, "Собственник", "Черновик", false, ""),
  line("budget-line-it", "2026-06-01", "Бюджет запуска", "IT", null, "IT / связь / системы", "ИТС, телефония, кассы и первичная настройка систем", 1100000, 220000, "Не определено", "На согласовании", true, "Не определён источник оплаты ИТС и кассового сопровождения."),
  line("budget-line-safety", "2026-05-01", "Бюджет запуска", "Охрана труда", null, "Охрана труда", "Инструктажи, журналы, СИЗ и обязательные мероприятия", 320000, 0, "Объект", "Черновик", false, ""),
  line("budget-line-other", "2026-06-01", "Бюджет запуска", "Администрация", null, "Прочие расходы запуска", "Резерв на оперативные расходы штаба запуска", 600000, 0, "Не определено", "Черновик", false, ""),
  line("budget-line-utilities-july", "2026-07-01", "Операционный бюджет", "Инженерная служба", null, "Коммунальные", "Коммунальные расходы июля", 3800000, 760000, "Объект", "Черновик", false, ""),
  line("budget-line-fb-july", "2026-07-01", "Операционный бюджет", "Служба питания", "Основной ресторан", "F&B", "Стартовая закупка продуктов и расходных материалов", 2400000, 480000, "Объект", "Черновик", false, ""),
  line("budget-line-spa-july", "2026-07-01", "Операционный бюджет", "SPA и wellness", null, "SPA", "Расходные материалы SPA при ограниченном запуске", 700000, 140000, "Объект", "На согласовании", true, "Решение зависит от сценария запуска SPA без медлицензии."),
  line("budget-line-beach-july", "2026-07-01", "Операционный бюджет", "Пляж и досуг", "Пляж", "Пляж", "Эксплуатация пляжной зоны и спасательный пост", 850000, 170000, "Собственник", "На согласовании", true, "Требуется решение по финансированию пляжной зоны.")
];

export const budgetOwnerDecisionTopics = [
  "методика платы УК",
  "кто несёт pre-opening май–июнь",
  "зимний режим",
  "ФОТ",
  "пляж",
  "SPA без медлицензии",
  "IT / ИТС",
  "коммунальные",
  "отрицательный результат зимой",
  "расходы собственника"
];

export const preopeningCategories = [
  "ФОТ",
  "Медосмотры",
  "Проживание персонала",
  "Питание персонала",
  "Обучение",
  "Форма",
  "IT / связь / системы",
  "Охрана труда",
  "Прочие расходы запуска"
];

export const operationalCategories = ["ФОТ", "Договоры", "Коммунальные", "F&B", "SPA", "Пляж", "IT", "Прочие расходы"];

export function budgetScenarioInput(input: NewBudgetScenarioInput, timestamp: string): BudgetScenario {
  return { id: `budget-scenario-${crypto.randomUUID()}`, propertyId: "demo-sudak", createdAt: timestamp, updatedAt: timestamp, ...input };
}

export function budgetLineInput(input: NewBudgetLineInput, timestamp: string): BudgetLine {
  return { id: `budget-line-${crypto.randomUUID()}`, propertyId: "demo-sudak", createdAt: timestamp, updatedAt: timestamp, ...input };
}

export function budgetVersionInput(input: NewBudgetVersionInput, timestamp: string, existing: BudgetVersion[]): BudgetVersion {
  return {
    id: `budget-version-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    versionNumber: input.versionNumber || getNextBudgetVersionNumber(existing),
    createdAt: timestamp,
    updatedAt: timestamp,
    ...input
  };
}

export function budgetAssumptionInput(input: NewBudgetAssumptionInput, timestamp: string): BudgetAssumption {
  return { id: `budget-assumption-${crypto.randomUUID()}`, propertyId: "demo-sudak", createdAt: timestamp, updatedAt: timestamp, ...input };
}

export function findAccountForBudgetLine(line: Pick<BudgetLine, "category" | "itemName" | "budgetType">, accounts: BudgetAccount[]) {
  const haystack = `${line.category} ${line.itemName}`.toLowerCase();
  return accounts.find((account) => haystack.includes(account.name.toLowerCase()))
    || accounts.find((account) => line.category === "ФОТ" && account.code === "PAYROLL.SALARY")
    || accounts.find((account) => line.category.includes("IT") && account.code === "OPEX.IT")
    || accounts.find((account) => line.budgetType === "CapEx" && account.code === "CAPEX")
    || accounts.find((account) => line.budgetType === "OS&E / FF&E" && account.code === "OSE")
    || accounts.find((account) => line.budgetType === "Бюджет запуска" && account.code === "PRE.OTHER")
    || accounts.find((account) => account.code === "OPEX.OTHER");
}

export function buildBudgetLineFromEntity(entity: LaunchEntity, timestamp: string): BudgetLine {
  const budgetType = entity.type === "contract" ? "Операционный бюджет" : entity.type === "procurement" ? "OS&E / FF&E" : "Расходы собственника";
  const category = entity.type === "contract" ? "Договоры" : entity.type === "procurement" ? "Закупки и комплектация" : entity.section;
  const paymentOwner = entity.type === "procurement" ? "Собственник" : entity.type === "contract" ? "Объект" : "Не определено";

  return budgetLineInput({
    scenarioId: baseScenarioId,
    budgetAccountId: undefined,
    budgetVersionId: undefined,
    sourceType: entity.type === "contract" ? "contract" : entity.type === "procurement" ? "procurement" : entity.type === "risk" ? "risk" : entity.type === "decision" ? "decision" : "launch_item",
    sourceId: entity.id,
    periodMonth: monthStart(entity.dueDate),
    budgetType,
    departmentName: entity.departmentName || entity.section,
    outletName: null,
    category,
    itemName: entity.title,
    amountWithoutTax: 0,
    taxAmount: 0,
    amountWithTax: 0,
    paymentOwner,
    status: entity.status === "Ожидает собственника" ? "На согласовании" : "Черновик",
    ownerDecisionRequired: entity.status === "Ожидает собственника",
    comment: entity.financialImpact
  }, timestamp);
}

export function buildStaffPlanBudgetLines(positions: StaffPlanPosition[], outlets: Outlet[], openingDate = "2026-07-01"): BudgetLine[] {
  return positions.flatMap((position) => {
    const outlet = outlets.find((item) => item.id === position.outletId);
    return months2026.flatMap((month) => {
      const amountWithoutTax = calculateMonthlyFot(position, month.index);
      if (amountWithoutTax <= 0) {
        return [];
      }
      const taxAmount = calculateMonthlyTax(position, month.index);
      const periodMonth = `2026-${String(month.index + 1).padStart(2, "0")}-01`;
      return [{
        id: `staff-budget-${position.id}-${String(month.index + 1).padStart(2, "0")}`,
        propertyId: position.propertyId,
        scenarioId: baseScenarioId,
        budgetAccountId: "PAYROLL.SALARY",
        budgetVersionId: baseVersionId,
        sourceType: "staff_plan",
        sourceId: position.id,
        periodMonth,
        budgetType: periodMonth < monthStart(openingDate) ? "Бюджет запуска" : "Операционный бюджет",
        departmentName: position.departmentName,
        outletName: outlet?.name ?? null,
        category: "ФОТ",
        itemName: position.positionName,
        amountWithoutTax,
        taxAmount,
        amountWithTax: amountWithoutTax + taxAmount,
        paymentOwner: "Объект",
        status: position.status === "Критическая вакансия" ? "На согласовании" : "Черновик",
        ownerDecisionRequired: position.status === "Критическая вакансия",
        comment: position.comment || `Автоматически из плана персонала: ${position.plannedHeadcount} чел., график ${position.schedulePattern}.`,
        createdAt: position.createdAt,
        updatedAt: position.updatedAt
      } satisfies BudgetLine];
    });
  });
}

export function getAllBudgetLines(manualLines: BudgetLine[], positions: StaffPlanPosition[], outlets: Outlet[]) {
  const staffLines = buildStaffPlanBudgetLines(positions, outlets);
  const manualKeys = new Set(
    manualLines
      .filter((item) => !item.budgetVersionId || item.budgetVersionId === baseVersionId)
      .map((item) => `${item.sourceType}:${item.sourceId}:${item.periodMonth}`)
  );
  return [...manualLines, ...staffLines.filter((item) => !manualKeys.has(`${item.sourceType}:${item.sourceId}:${item.periodMonth}`))];
}

export function enrichBudgetLinesWithAccounts(lines: BudgetLine[], accounts: BudgetAccount[]) {
  return lines.map((line) => ({
    ...line,
    budgetAccountId: line.budgetAccountId || findAccountForBudgetLine(line, accounts)?.id || null
  }));
}

export function calculateBudgetKpis(lines: BudgetLine[]) {
  const preopening = lines.filter((item) => item.budgetType === "Бюджет запуска");
  const operational = lines.filter((item) => item.budgetType === "Операционный бюджет");
  const julyOperational = operational.filter((item) => item.periodMonth === "2026-07-01");
  const julDecOperational = operational.filter((item) => item.periodMonth >= "2026-07-01" && item.periodMonth <= "2026-12-01");

  return {
    preopeningTotal: sum(preopening),
    fotBeforeOpening: sum(preopening.filter((item) => item.category === "ФОТ")),
    operationalJuly: sum(julyOperational),
    operationalJulDec: sum(julDecOperational),
    pendingLines: lines.filter((item) => item.status === "На согласовании").length,
    ownerDecisionLines: lines.filter((item) => item.ownerDecisionRequired).length,
    ownerExpenses: sum(lines.filter((item) => item.paymentOwner === "Собственник")),
    undefinedPayment: lines.filter((item) => item.paymentOwner === "Не определено").length
  };
}

export function calculateCashGap(lines: BudgetLine[], launchNeeds: LaunchNeed[] = []) {
  const relevant = lines.filter((item) => (item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено") && item.status !== "Отклонено");
  const activeLineIds = new Set(lines.filter((item) => item.status !== "Отклонено").map((item) => item.id));
  const sourceNeedIds = new Set(lines.filter((item) => item.status !== "Отклонено" && item.sourceType === "launch_need" && item.sourceId).map((item) => item.sourceId as string));
  const relevantNeeds = launchNeeds.filter(
    (item) =>
      (item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено") &&
      !["Отклонено", "Отложено"].includes(item.status) &&
      item.remainingNeedAmount > 0 &&
      (!item.linkedBudgetLineId || !activeLineIds.has(item.linkedBudgetLineId)) &&
      !sourceNeedIds.has(item.id)
  );
  const month = (value: string) => sum(relevant.filter((item) => item.periodMonth === value));
  const needMonth = (value: string) => relevantNeeds.filter((item) => item.periodMonth === value).reduce((total, item) => total + item.remainingNeedAmount, 0);

  return {
    total: sum(relevant) + relevantNeeds.reduce((total, item) => total + item.remainingNeedAmount, 0),
    may: month("2026-05-01") + needMonth("2026-05-01"),
    june: month("2026-06-01") + needMonth("2026-06-01"),
    july: month("2026-07-01") + needMonth("2026-07-01"),
    augustDecember: sum(relevant.filter((item) => item.periodMonth >= "2026-08-01" && item.periodMonth <= "2026-12-01")) + relevantNeeds.filter((item) => (item.periodMonth ?? "") >= "2026-08-01" && (item.periodMonth ?? "") <= "2026-12-01").reduce((total, item) => total + item.remainingNeedAmount, 0),
    byMonth: ["2026-05-01", "2026-06-01", "2026-07-01", "2026-08-01", "2026-09-01", "2026-10-01", "2026-11-01", "2026-12-01"].map((month) => ({
      month,
      amount: sum(relevant.filter((item) => item.periodMonth === month)) + needMonth(month)
    }))
  };
}

export function calculateManagementFee(assumptions: BudgetAssumption[], settings: ManagementFeeSettings) {
  return assumptions.map((item) => {
    const fee = settings.selectedScenario === "7,5% от выручки"
      ? item.totalRevenue * 0.075
      : item.totalRevenue * 0.02 + Math.max(item.gop, 0) * 0.1;
    return { ...item, fee };
  });
}

export function createMemoFromBudgetLine(line: BudgetLine, memoNumber: string): Memo {
  const timestamp = new Date().toISOString();
  const decisionDeadline = addDays(timestamp, 3);

  return {
    id: `memo-budget-${line.id}-${Date.now()}`,
    memoNumber,
    sourceId: line.id,
    sourceType: "budget_line",
    object: "Курортный отель, Судак",
    recipient: "Заказчик / собственник",
    sender: "UPRO GROUP",
    type: "О бюджетном изменении",
    title: `${memoNumber} — ${line.departmentName || line.category} — О согласовании бюджетной строки: ${line.itemName}`,
    status: "Создана",
    essence: `UPRO GROUP фиксирует необходимость согласования бюджетной строки “${line.itemName}”. Основание: ${line.comment || "строка сформирована в рамках бюджетного контура штаба запуска."}`,
    currentState: `Месяц: ${formatMonth(line.periodMonth)}. Тип бюджета: ${line.budgetType}. Категория: ${line.category}. Департамент: ${line.departmentName || "не указан"}. Аутлет: ${line.outletName || "не указан"}. Статус строки: ${line.status}.`,
    openingDateImpact: `Бюджетная строка влияет на финансирование запуска / операционный бюджет в период ${formatMonth(line.periodMonth)}. При отсутствии решения возможна задержка закупок, договорных обязательств или подготовки службы.`,
    financialImpact: `Сумма без налогов: ${money(line.amountWithoutTax)}. Налоги / начисления: ${money(line.taxAmount)}. Сумма с налогами: ${money(line.amountWithTax)}. Источник оплаты: ${line.paymentOwner}.`,
    operationalRisks: "Операционный риск связан с отсутствием подтверждённого источника оплаты, срока финансирования или ответственного за исполнение бюджетной строки.",
    uproPosition: "UPRO GROUP считает необходимым фиксировать бюджетные строки, влияющие на запуск, в отдельном контуре согласования с собственником / заказчиком.",
    uproProposal: "Предлагаем согласовать сумму, источник оплаты, статус строки и предельный срок финансирования либо отклонить строку с указанием альтернативного сценария.",
    ownerRequest: "Просим подтвердить согласование бюджетной строки, источник оплаты и ответственное лицо за исполнение.",
    ownerDecision: "",
    decisionDeadline,
    responseDueDate: decisionDeadline,
    attachments: "Бюджетная строка, расчёт суммы, связанные вопросы штаба запуска при наличии.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createActionFromBudgetLine(line: BudgetLine): ActionItem {
  const timestamp = new Date().toISOString();
  return {
    id: `action-budget-${line.id}-${Date.now()}`,
    propertyId: line.propertyId,
    sourceType: "budget_line",
    sourceId: line.id,
    title: `Согласовать бюджетную строку: ${line.itemName}`,
    description: `Необходимо согласовать бюджетную строку “${line.itemName}” на сумму ${money(line.amountWithTax)}. Источник оплаты: ${line.paymentOwner}.`,
    responsible: line.paymentOwner === "Не определено" ? "Собственник" : line.paymentOwner,
    coResponsible: "UPRO GROUP",
    dueDate: addDays(timestamp, 3),
    status: "Новое",
    priority: line.ownerDecisionRequired || line.paymentOwner === "Не определено" ? "Высокий" : "Средний",
    openingDateImpact: "Согласование бюджетной строки влияет на финансирование запуска и выполнение связанных работ / закупок.",
    comment: line.comment || `Создано из бюджетной строки ${line.itemName}.`,
    createdAt: timestamp,
    updatedAt: timestamp,
    closedAt: null
  };
}

export function budgetLineMemoLink(lineId: string, memoId: string, timestamp: string): BudgetLineMemo {
  return { id: `budget-line-memo-${crypto.randomUUID()}`, budgetLineId: lineId, memoId, createdAt: timestamp };
}

export function budgetLineActionLink(lineId: string, actionItemId: string, timestamp: string): BudgetLineAction {
  return { id: `budget-line-action-${crypto.randomUUID()}`, budgetLineId: lineId, actionItemId, createdAt: timestamp };
}

export function sum(lines: BudgetLine[]) {
  return lines.reduce((total, item) => total + item.amountWithTax, 0);
}

export function groupSum(lines: BudgetLine[], predicate: (line: BudgetLine) => boolean) {
  return sum(lines.filter(predicate));
}

export function money(value: number) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(value)) + " ₽";
}

export function monthStart(value: string) {
  return `${value.slice(0, 7)}-01`;
}

function addDays(value: string, days: number) {
  const date = new Date(value);
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function formatMonth(value: string) {
  return new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }).format(new Date(value));
}

function scenario(id: string, name: string, description: string, openingDate: string, seasonalityModel: string, managementFeeModel: string, winterMode: string | null, status: string): BudgetScenario {
  return { id, propertyId: "demo-sudak", name, description, openingDate, seasonalityModel, managementFeeModel, winterMode, status, createdAt: now, updatedAt: now };
}

function account(
  id: string,
  name: string,
  parentCode: string | null,
  budgetSection: string,
  departmentName: string | null,
  isPreopening: boolean,
  isOperational: boolean,
  isCapex: boolean,
  isPayroll: boolean,
  isRevenue: boolean,
  modelSheetName: string,
  modelRowLabel: string,
  sortOrder: number
): BudgetAccount {
  return {
    id,
    code: id,
    name,
    parentCode,
    budgetSection,
    departmentName,
    isPreopening,
    isOperational,
    isCapex,
    isPayroll,
    isRevenue,
    modelSheetName,
    modelRowLabel,
    sortOrder,
    createdAt: now,
    updatedAt: now
  };
}

function assumption(periodMonth: string, roomRevenue: number, totalRevenue: number, gop: number, occupancy: number, adr: number): BudgetAssumption {
  return {
    id: `budget-assumption-${periodMonth}`,
    propertyId: "demo-sudak",
    scenarioId: baseScenarioId,
    periodMonth,
    roomRevenue,
    totalRevenue,
    gop,
    occupancy,
    adr,
    comment: "",
    createdAt: now,
    updatedAt: now
  };
}

function getNextBudgetVersionNumber(existing: BudgetVersion[]) {
  const max = existing
    .map((item) => item.versionNumber)
    .filter((value) => value?.startsWith("БЮД-2026-"))
    .map((value) => Number(value.split("-").at(-1)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);
  return `БЮД-2026-${String(max + 1).padStart(3, "0")}`;
}

function line(
  id: string,
  periodMonth: string,
  budgetType: BudgetLine["budgetType"],
  departmentName: string,
  outletName: string | null,
  category: string,
  itemName: string,
  amountWithoutTax: number,
  taxAmount: number,
  paymentOwner: BudgetLine["paymentOwner"],
  status: BudgetLine["status"],
  ownerDecisionRequired: boolean,
  comment: string
): BudgetLine {
  return {
    id,
    propertyId: "demo-sudak",
    scenarioId: baseScenarioId,
    budgetAccountId: seedAccountForCategory(category, budgetType),
    budgetVersionId: baseVersionId,
    sourceType: "manual",
    sourceId: null,
    periodMonth,
    budgetType,
    departmentName,
    outletName,
    category,
    itemName,
    amountWithoutTax,
    taxAmount,
    amountWithTax: amountWithoutTax + taxAmount,
    paymentOwner,
    status,
    ownerDecisionRequired,
    comment,
    createdAt: now,
    updatedAt: now
  };
}

function seedAccountForCategory(category: string, budgetType: BudgetLine["budgetType"]) {
  if (category.includes("Медосмотр")) return "PRE.MED";
  if (category.includes("Проживание")) return "PRE.ACCOMMODATION";
  if (category.includes("Питание")) return "PRE.MEALS";
  if (category.includes("Обучение")) return "PRE.TRAINING";
  if (category.includes("Форма")) return "PRE.UNIFORM";
  if (category.includes("IT")) return "OPEX.IT";
  if (category.includes("Коммун")) return "OPEX.UTILITIES";
  if (category.includes("F&B")) return "OPEX.OTHER";
  if (category.includes("SPA")) return "OPEX.OTHER";
  if (category.includes("Пляж")) return "OPEX.OTHER";
  if (budgetType === "OS&E / FF&E") return "OSE";
  if (budgetType === "CapEx") return "CAPEX";
  if (budgetType === "Бюджет запуска") return "PRE.OTHER";
  return "OPEX.OTHER";
}
