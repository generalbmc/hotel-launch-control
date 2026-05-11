export const STATUSES = [
  "Не начато",
  "В работе",
  "Ожидает решения",
  "Ожидает документы",
  "Ожидает подрядчика",
  "Ожидает собственника",
  "Просрочено",
  "Под риском",
  "Закрыто",
  "Снято"
] as const;

export const RISK_LEVELS = ["Низкий", "Средний", "Высокий", "Критический"] as const;

export const ROLES = [
  "Собственник",
  "Управляющая компания",
  "Генеральный менеджер",
  "Руководитель службы",
  "Исполнитель",
  "Наблюдатель"
] as const;

export const MEMO_TYPES = [
  "О критическом блокере открытия",
  "О риске переноса запуска",
  "О бюджетном изменении",
  "О необходимости решения собственника",
  "О зоне ответственности",
  "О договорном риске",
  "О неготовности службы",
  "О риске продаж / бронирований",
  "О риске безопасности гостей",
  "О риске репутационных потерь"
] as const;

export const ACTION_STATUSES = [
  "Новое",
  "В работе",
  "Ожидает собственника",
  "Ожидает подрядчика",
  "Просрочено",
  "Закрыто",
  "Снято"
] as const;

export const ACTION_PRIORITIES = ["Низкий", "Средний", "Высокий", "Критический"] as const;
export const BUDGET_TYPES = ["Бюджет запуска", "Операционный бюджет", "CapEx", "OS&E / FF&E", "Расходы собственника"] as const;
export const PAYMENT_OWNERS = ["Собственник", "Объект", "УК", "Подрядчик", "Не определено"] as const;
export const BUDGET_STATUSES = ["Черновик", "На согласовании", "Утверждено", "Отклонено"] as const;
export const BUDGET_SOURCE_TYPES = ["staff_plan", "contract", "procurement", "launch_item", "launch_need", "risk", "decision", "memo", "manual"] as const;
export const LAUNCH_NEED_STATUSES = ["Черновик", "На согласовании", "Утверждено", "Заказано", "Оплачено", "Получено", "Отложено", "Отклонено"] as const;
export const CLIENT_STATUSES = ["Не передано", "Передано заказчику", "Ожидает ответа", "Ответ получен", "Согласовано", "Отклонено", "Нужна встреча"] as const;
export const COMMUNICATION_CHANNELS = ["Email", "Внутренний чат", "WhatsApp / Telegram вручную", "Звонок", "Совещание"] as const;
export const COMMUNICATION_STATUSES = ["Черновик", "Готово к отправке", "Отправлено", "Ответ получен", "Закрыто"] as const;
export const MEETING_AGENDA_STATUSES = ["Не обсуждалось", "Обсуждено", "Решение принято", "Требует доработки", "Передано заказчику", "Закрыто"] as const;
export const RESPONSIBILITY_ROLES = ["отвечает", "согласует", "исполняет", "информируется", "не участвует"] as const;
export const LAUNCH_SCENARIO_STATUSES = ["Черновик", "На согласовании", "Активный", "Архив"] as const;
export const WEEKLY_REPORT_TYPES = ["Еженедельный отчёт руководителя открытия", "Отчёт заказчику", "Бюджетный отчёт", "Отчёт по потребности запуска"] as const;

export type Status = (typeof STATUSES)[number];
export type RiskLevel = (typeof RISK_LEVELS)[number];
export type Role = (typeof ROLES)[number];
export type MemoType = (typeof MEMO_TYPES)[number];
export type ActionStatus = (typeof ACTION_STATUSES)[number];
export type ActionPriority = (typeof ACTION_PRIORITIES)[number];
export type BudgetType = (typeof BUDGET_TYPES)[number];
export type PaymentOwner = (typeof PAYMENT_OWNERS)[number];
export type BudgetStatus = (typeof BUDGET_STATUSES)[number];
export type BudgetSourceType = (typeof BUDGET_SOURCE_TYPES)[number];
export type LaunchNeedStatus = (typeof LAUNCH_NEED_STATUSES)[number];
export type ClientStatus = (typeof CLIENT_STATUSES)[number];
export type CommunicationChannel = (typeof COMMUNICATION_CHANNELS)[number];
export type CommunicationStatus = (typeof COMMUNICATION_STATUSES)[number];
export type MeetingAgendaStatus = (typeof MEETING_AGENDA_STATUSES)[number];
export type ResponsibilityRole = (typeof RESPONSIBILITY_ROLES)[number];
export type LaunchScenarioStatus = (typeof LAUNCH_SCENARIO_STATUSES)[number];
export type WeeklyReportType = (typeof WEEKLY_REPORT_TYPES)[number];

export type ClientForwardingFields = {
  forwardedToClient?: boolean;
  clientForwardedAt?: string | null;
  clientForwardedBy?: string | null;
  clientStatus?: ClientStatus | string | null;
  clientResponse?: string | null;
  clientResponseAt?: string | null;
};

export type PropertySettings = {
  name: string;
  city: string;
  propertyType: string;
  plannedOpeningDate: string;
  ownerCustomer: string;
  managementCompany: string;
  launchManager: string;
  currentStatus: string;
  comment: string;
  realMode: boolean;
  demoSeedDisabled: boolean;
  setupCompleted?: boolean;
  preopeningStartDate?: string;
  operatingPeriodEndDate?: string;
  defaultPayrollTaxRate?: number;
  defaultPreopeningPaymentOwner?: PaymentOwner | string;
  defaultOperationalPaymentOwner?: PaymentOwner | string;
  clientContactName?: string;
  clientContactEmail?: string;
  clientContactPhone?: string;
  launchManagerName?: string;
  launchManagerEmail?: string;
};

export type BrandSettings = {
  companyName: string;
  logoTextOrUrl: string;
  contactPerson: string;
  position: string;
  email: string;
  phone: string;
  documentSignature: string;
  primaryColor: string;
};

export type DocumentSettings = {
  property: PropertySettings;
  brand: BrandSettings;
};

export type EntityType =
  | "blocker"
  | "risk"
  | "decision"
  | "budget-change"
  | "staffing"
  | "department"
  | "document"
  | "contract"
  | "procurement"
  | "contractor-note";

export type MemoStatus =
  | "Черновик"
  | "Создана"
  | "К отправке"
  | "На согласовании"
  | "Направлена"
  | "Ответ получен"
  | "Закрыта"
  | "Отправлена"
  | "Принято в работу";
export type MeetingMinutesStatus = "Черновик" | "Направлен" | "Закрыт";

export type EntityMemoStatus = "Не требуется" | "Нужна" | "Создана" | "Сформирована" | "Направлена" | "Отправлена" | "Закрыта";

export type LaunchComment = {
  id: string;
  author: string;
  text: string;
  createdAt: string;
};

export type LaunchEntity = ClientForwardingFields & {
  id: string;
  type: EntityType;
  object: string;
  section: string;
  title: string;
  description: string;
  departmentName?: string | null;
  status: Status;
  riskLevel: RiskLevel;
  openingDateImpact: string;
  financialImpact: string;
  operationalRisks: string;
  owner: string;
  coOwner: string;
  dueDate: string;
  ownerRequest: string;
  ownerActionRequired?: string;
  todayStatus?: string | null;
  todayUpdate?: string | null;
  nextStep?: string | null;
  lastUpdatedBy?: string | null;
  lastStatusUpdateAt?: string | null;
  ownerDecision?: string | null;
  ownerDecisionDate?: string | null;
  ownerDecisionComment?: string | null;
  uproPosition: string;
  uproRecommendation?: string | null;
  escalationRequired?: boolean;
  escalationReason?: string | null;
  memoRequired?: boolean;
  needsMemo: boolean;
  memoStatus: EntityMemoStatus;
  comments?: LaunchComment[];
  createdAt: string;
  updatedAt: string;
};

export type Memo = ClientForwardingFields & {
  id: string;
  memoNumber: string;
  sourceId: string;
  sourceType: EntityType | "budget_line" | "launch_need" | "meeting_agenda" | "responsibility_item" | "launch_scenario";
  object: string;
  recipient: string;
  sender: string;
  type: MemoType;
  title: string;
  status: MemoStatus;
  essence: string;
  currentState: string;
  openingDateImpact: string;
  financialImpact: string;
  operationalRisks: string;
  uproPosition: string;
  uproProposal: string;
  ownerRequest: string;
  ownerDecision?: string;
  decisionDeadline: string;
  responseDueDate: string;
  attachments: string;
  createdAt: string;
  updatedAt: string;
};

export type LaunchNeed = ClientForwardingFields & {
  id: string;
  propertyId: string;
  sourceFile?: string | null;
  sourceSheet?: string | null;
  sourceRowNumber?: number | null;
  departmentName?: string | null;
  subdepartmentName?: string | null;
  outletName?: string | null;
  needGroup?: string | null;
  needCategory?: string | null;
  needItem: string;
  quantity?: number | null;
  unit?: string | null;
  unitPrice?: number | null;
  totalAmount: number;
  periodMonth?: string | null;
  needPeriod?: string | null;
  budgetType?: BudgetType | string | null;
  paymentOwner?: PaymentOwner | string | null;
  issuedAmount: number;
  paidAmount: number;
  remainingNeedAmount: number;
  status: LaunchNeedStatus;
  priority: ActionPriority;
  criticalForOpening: boolean;
  canBeDeferred: boolean;
  responsible?: string | null;
  approver?: string | null;
  ownerDecisionRequired: boolean;
  linkedBudgetLineId?: string | null;
  linkedLaunchItemId?: string | null;
  linkedMemoId?: string | null;
  linkedActionItemId?: string | null;
  deliveryDeadline?: string | null;
  productionTime?: string | null;
  deliveryTime?: string | null;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ActionItem = ClientForwardingFields & {
  id: string;
  propertyId: string;
  sourceType?: string;
  sourceId?: string;
  title: string;
  description: string;
  responsible: string;
  coResponsible: string;
  dueDate: string;
  status: ActionStatus;
  priority: ActionPriority;
  openingDateImpact: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string | null;
};

export type AuditLog = {
  id: string;
  propertyId: string;
  entityType: string;
  entityId: string;
  fieldName: string;
  oldValue: string;
  newValue: string;
  changedBy?: string | null;
  comment?: string | null;
  createdAt: string;
};

export type WeeklyReport = ClientForwardingFields & {
  id: string;
  propertyId: string;
  reportNumber: string;
  reportType: WeeklyReportType | string;
  versionLabel: string;
  generatedBy: string;
  memoIds: string[];
  budgetLineIds: string[];
  launchNeedIds: string[];
  decisionIds: string[];
  periodStart: string;
  periodEnd: string;
  title: string;
  summary: string;
  body: string;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type WeeklyReportMemo = {
  id: string;
  weeklyReportId: string;
  memoId: string;
  createdAt: string;
};

export type MeetingMinutes = {
  id: string;
  propertyId: string;
  minuteNumber: string;
  meetingDate: string;
  title: string;
  summary: string;
  decisions: string;
  actionItems: string;
  risks: string;
  nextSteps: string;
  status: MeetingMinutesStatus;
  sentAt?: string | null;
  closedAt?: string | null;
  approvedBy?: string | null;
  ownerDecisions?: string | null;
  uproPosition?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type MeetingMinuteMemo = {
  id: string;
  meetingMinuteId: string;
  memoId: string;
  createdAt: string;
};

export type MeetingMinuteAction = {
  id: string;
  meetingMinuteId: string;
  actionItemId: string;
  createdAt: string;
};

export type MeetingAgendaItem = ClientForwardingFields & {
  id: string;
  propertyId: string;
  meetingId?: string | null;
  sourceType?: string | null;
  sourceId?: string | null;
  title: string;
  description: string;
  discussionStatus: MeetingAgendaStatus | string;
  decisionText: string;
  responsible: string;
  dueDate?: string | null;
  createActionRequired: boolean;
  createMemoRequired: boolean;
  forwardToClient: boolean;
  includeInProtocol: boolean;
  linkedActionItemId?: string | null;
  linkedMemoId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ResponsibilityItem = {
  id: string;
  propertyId: string;
  sourceType?: string | null;
  sourceId?: string | null;
  direction: string;
  question: string;
  customerRole: ResponsibilityRole | string;
  managementCompanyRole: ResponsibilityRole | string;
  contractorRole: ResponsibilityRole | string;
  departmentHeadRole: ResponsibilityRole | string;
  responsible: string;
  approver: string;
  informed: string;
  status: string;
  comment: string;
  linkedActionItemId?: string | null;
  linkedLaunchItemId?: string | null;
  linkedMemoId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type LaunchScenario = ClientForwardingFields & {
  id: string;
  propertyId: string;
  name: string;
  description: string;
  conditions: string;
  advantages: string;
  risks: string;
  financialImpact: string;
  customerDecisionRequired: boolean;
  status: LaunchScenarioStatus | string;
  isActive: boolean;
  linkedActionItemId?: string | null;
  linkedMemoId?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type Outlet = {
  id: string;
  propertyId: string;
  departmentName: string;
  name: string;
  outletType: string;
  openingDate?: string | null;
  operatingHours?: string | null;
  status: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
};

export type StaffPlanPosition = {
  id: string;
  propertyId: string;
  departmentName: string;
  outletId?: string | null;
  positionName: string;
  shiftType: string;
  postsPerShift: number;
  shiftsPerDay: number;
  schedulePattern: string;
  plannedHeadcount: number;
  monthlySalary: number;
  shiftRate?: number | null;
  taxRate: number;
  startDate?: string | null;
  endDate?: string | null;
  employmentType: string;
  status: string;
  comment: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetScenario = {
  id: string;
  propertyId: string;
  name: string;
  description: string;
  openingDate: string;
  seasonalityModel: string;
  managementFeeModel: string;
  winterMode?: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
};

export type BudgetLine = ClientForwardingFields & {
  id: string;
  propertyId: string;
  scenarioId?: string | null;
  budgetAccountId?: string | null;
  budgetVersionId?: string | null;
  sourceType?: BudgetSourceType | string | null;
  sourceId?: string | null;
  periodMonth: string;
  budgetType: BudgetType;
  departmentName?: string | null;
  outletName?: string | null;
  category: string;
  itemName: string;
  amountWithoutTax: number;
  taxAmount: number;
  amountWithTax: number;
  paymentOwner: PaymentOwner;
  status: BudgetStatus;
  ownerDecisionRequired: boolean;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BudgetAccount = {
  id: string;
  code: string;
  name: string;
  parentCode?: string | null;
  budgetSection: string;
  departmentName?: string | null;
  isPreopening: boolean;
  isOperational: boolean;
  isCapex: boolean;
  isPayroll: boolean;
  isRevenue: boolean;
  modelSheetName?: string | null;
  modelRowLabel?: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export type BudgetVersion = {
  id: string;
  propertyId: string;
  versionNumber: string;
  name: string;
  description: string;
  status: "Черновик" | "На согласовании" | "Утверждена" | "Архив" | string;
  createdBy?: string | null;
  approvedBy?: string | null;
  approvedAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type BudgetAssumption = {
  id: string;
  propertyId: string;
  scenarioId?: string | null;
  periodMonth: string;
  roomRevenue: number;
  totalRevenue: number;
  gop: number;
  occupancy?: number | null;
  adr?: number | null;
  comment?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ManagementFeeSettings = {
  selectedScenario: "7,5% от выручки" | "2% от выручки + 10% от положительного GOP";
  comment: string;
  ownerDecisionRequired: boolean;
};

export type WinterModeSettings = {
  selectedScenario: string;
  description: string;
  payrollImpact: string;
  utilitiesImpact: string;
  revenueImpact: string;
  risks: string;
  ownerDecisionRequired: boolean;
};

export type BudgetLineMemo = {
  id: string;
  budgetLineId: string;
  memoId: string;
  createdAt: string;
};

export type BudgetLineAction = {
  id: string;
  budgetLineId: string;
  actionItemId: string;
  createdAt: string;
};

export type Communication = {
  id: string;
  propertyId: string;
  sourceType?: string | null;
  sourceId?: string | null;
  recipientType: string;
  recipientName?: string | null;
  recipientEmail?: string | null;
  subject: string;
  body: string;
  channel: CommunicationChannel;
  status: CommunicationStatus;
  sentAt?: string | null;
  responseReceived: boolean;
  responseText?: string | null;
  responseAt?: string | null;
  createdAt: string;
  updatedAt: string;
};

export type NewCommunicationInput = Pick<
  Communication,
  "sourceType" | "sourceId" | "recipientType" | "recipientName" | "recipientEmail" | "subject" | "body" | "channel" | "status" | "sentAt" | "responseReceived" | "responseText" | "responseAt"
>;

export type NewMeetingAgendaItemInput = Pick<
  MeetingAgendaItem,
  | "meetingId"
  | "sourceType"
  | "sourceId"
  | "title"
  | "description"
  | "discussionStatus"
  | "decisionText"
  | "responsible"
  | "dueDate"
  | "createActionRequired"
  | "createMemoRequired"
  | "forwardToClient"
  | "includeInProtocol"
>;

export type NewResponsibilityItemInput = Pick<
  ResponsibilityItem,
  | "sourceType"
  | "sourceId"
  | "direction"
  | "question"
  | "customerRole"
  | "managementCompanyRole"
  | "contractorRole"
  | "departmentHeadRole"
  | "responsible"
  | "approver"
  | "informed"
  | "status"
  | "comment"
>;

export type NewLaunchScenarioInput = Pick<
  LaunchScenario,
  | "name"
  | "description"
  | "conditions"
  | "advantages"
  | "risks"
  | "financialImpact"
  | "customerDecisionRequired"
  | "status"
  | "isActive"
>;

export type NewActionItemInput = Pick<
  ActionItem,
  | "title"
  | "description"
  | "responsible"
  | "coResponsible"
  | "dueDate"
  | "status"
  | "priority"
  | "openingDateImpact"
  | "comment"
> & {
  sourceType?: string;
  sourceId?: string;
};

export type NewWeeklyReportInput = Pick<
  WeeklyReport,
  "periodStart" | "periodEnd" | "title" | "summary" | "body" | "status" | "versionLabel" | "generatedBy"
> & {
  reportType?: WeeklyReportType | string;
  reportNumber?: string;
  memoIds?: string[];
  budgetLineIds?: string[];
  launchNeedIds?: string[];
  decisionIds?: string[];
};

export type NewMeetingMinutesInput = Pick<
  MeetingMinutes,
  "meetingDate" | "title" | "summary" | "decisions" | "actionItems" | "risks" | "nextSteps" | "status"
> & {
  minuteNumber?: string;
  ownerDecisions?: string | null;
  uproPosition?: string | null;
  memoIds?: string[];
  actionItemIds?: string[];
};

export type NewOutletInput = Pick<
  Outlet,
  "departmentName" | "name" | "outletType" | "openingDate" | "operatingHours" | "status" | "comment"
>;

export type NewStaffPlanPositionInput = Pick<
  StaffPlanPosition,
  | "departmentName"
  | "outletId"
  | "positionName"
  | "shiftType"
  | "postsPerShift"
  | "shiftsPerDay"
  | "schedulePattern"
  | "plannedHeadcount"
  | "monthlySalary"
  | "shiftRate"
  | "taxRate"
  | "startDate"
  | "endDate"
  | "employmentType"
  | "status"
  | "comment"
>;

export type NewBudgetScenarioInput = Pick<
  BudgetScenario,
  "name" | "description" | "openingDate" | "seasonalityModel" | "managementFeeModel" | "winterMode" | "status"
>;

export type NewBudgetLineInput = Pick<
  BudgetLine,
  | "scenarioId"
  | "budgetAccountId"
  | "budgetVersionId"
  | "sourceType"
  | "sourceId"
  | "periodMonth"
  | "budgetType"
  | "departmentName"
  | "outletName"
  | "category"
  | "itemName"
  | "amountWithoutTax"
  | "taxAmount"
  | "amountWithTax"
  | "paymentOwner"
  | "status"
  | "ownerDecisionRequired"
  | "comment"
>;

export type NewBudgetVersionInput = Pick<
  BudgetVersion,
  "name" | "description" | "status" | "createdBy" | "approvedBy" | "approvedAt"
> & {
  versionNumber?: string;
};

export type NewBudgetAssumptionInput = Pick<
  BudgetAssumption,
  "scenarioId" | "periodMonth" | "roomRevenue" | "totalRevenue" | "gop" | "occupancy" | "adr" | "comment"
>;

export type NewLaunchNeedInput = Pick<
  LaunchNeed,
  | "sourceFile"
  | "sourceSheet"
  | "sourceRowNumber"
  | "departmentName"
  | "subdepartmentName"
  | "outletName"
  | "needGroup"
  | "needCategory"
  | "needItem"
  | "quantity"
  | "unit"
  | "unitPrice"
  | "totalAmount"
  | "periodMonth"
  | "needPeriod"
  | "budgetType"
  | "paymentOwner"
  | "issuedAmount"
  | "paidAmount"
  | "remainingNeedAmount"
  | "status"
  | "priority"
  | "criticalForOpening"
  | "canBeDeferred"
  | "responsible"
  | "approver"
  | "ownerDecisionRequired"
  | "deliveryDeadline"
  | "productionTime"
  | "deliveryTime"
  | "comment"
>;

export type TemplateCreateResult = {
  createdCount: number;
  skippedCount: number;
  alreadyHadTemplate: boolean;
};

export type DepartmentReadiness = {
  id: string;
  name: string;
  readiness: number;
  status: Status;
  owner: string;
  blockerCount: number;
  people?: number;
  standards?: number;
  equipment?: number;
  contracts?: number;
  training?: number;
  documents?: number;
};

export type StaffReadiness = {
  id: string;
  department: string;
  planned: number;
  hired: number;
  trained: number;
  status: Status;
};

export type NewEntityInput = Pick<
  LaunchEntity,
  | "type"
  | "section"
  | "title"
  | "description"
  | "status"
  | "riskLevel"
  | "openingDateImpact"
  | "financialImpact"
  | "operationalRisks"
  | "owner"
  | "coOwner"
  | "dueDate"
  | "ownerRequest"
  | "uproPosition"
> & {
  departmentName?: string | null;
};
