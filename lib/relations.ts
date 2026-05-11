import { entityTypeToRoute } from "@/lib/routes";
import type { ActionItem, BudgetLine, LaunchEntity, LaunchNeed, MeetingAgendaItem, Memo, WeeklyReport } from "@/lib/types";

export type RelationSourceType = "launch_need" | "budget_line" | "launch_item" | "memo" | "action_item" | "meeting_agenda" | "weekly_report";

export type RelationState = {
  launchNeeds: LaunchNeed[];
  budgetLines: BudgetLine[];
  entities: LaunchEntity[];
  memos: Memo[];
  actions: ActionItem[];
  meetingAgendaItems: MeetingAgendaItem[];
  weeklyReports: WeeklyReport[];
};

export type RelatedRecord = {
  sourceType: RelationSourceType;
  sourceId: string;
  label: string;
  title: string;
  href: string;
  status?: string;
  forwardedToClient?: boolean;
  clientStatus?: string | null;
  clientResponse?: string | null;
  clientResponseAt?: string | null;
};

export function getRelatedRecords(sourceType: RelationSourceType, sourceId: string, state: RelationState): RelatedRecord[] {
  const records: RelatedRecord[] = [];

  if (sourceType === "launch_need") {
    const need = state.launchNeeds.find((item) => item.id === sourceId);
    if (need?.linkedBudgetLineId) addRecord(records, "budget_line", need.linkedBudgetLineId, state);
    if (need?.linkedLaunchItemId) addRecord(records, "launch_item", need.linkedLaunchItemId, state);
    if (need?.linkedMemoId) addRecord(records, "memo", need.linkedMemoId, state);
    if (need?.linkedActionItemId) addRecord(records, "action_item", need.linkedActionItemId, state);
    state.budgetLines.filter((item) => item.sourceType === "launch_need" && item.sourceId === sourceId).forEach((item) => addRecord(records, "budget_line", item.id, state));
    state.entities.filter((item) => item.id === need?.linkedLaunchItemId || item.title.includes(need?.needItem ?? "__none__")).forEach((item) => addRecord(records, "launch_item", item.id, state));
    state.memos.filter((item) => item.sourceType === "launch_need" && item.sourceId === sourceId).forEach((item) => addRecord(records, "memo", item.id, state));
    state.actions.filter((item) => item.sourceType === "launch_need" && item.sourceId === sourceId).forEach((item) => addRecord(records, "action_item", item.id, state));
  }

  if (sourceType === "budget_line") {
    const line = state.budgetLines.find((item) => item.id === sourceId);
    if (line?.sourceType === "launch_need" && line.sourceId) addRecord(records, "launch_need", line.sourceId, state);
    state.launchNeeds.filter((item) => item.linkedBudgetLineId === sourceId).forEach((item) => addRecord(records, "launch_need", item.id, state));
    state.memos.filter((item) => item.sourceType === "budget_line" && item.sourceId === sourceId).forEach((item) => addRecord(records, "memo", item.id, state));
    state.actions.filter((item) => item.sourceType === "budget_line" && item.sourceId === sourceId).forEach((item) => addRecord(records, "action_item", item.id, state));
  }

  if (sourceType === "launch_item") {
    state.memos.filter((item) => item.sourceId === sourceId).forEach((item) => addRecord(records, "memo", item.id, state));
    state.actions.filter((item) => item.sourceType === "launch_item" && item.sourceId === sourceId).forEach((item) => addRecord(records, "action_item", item.id, state));
    state.meetingAgendaItems.filter((item) => item.sourceType === "launch_item" && item.sourceId === sourceId).forEach((item) => addRecord(records, "meeting_agenda", item.id, state));
  }

  if (sourceType === "memo") {
    const memo = state.memos.find((item) => item.id === sourceId);
    if (memo?.sourceType && memo.sourceId && isRelationSourceType(memo.sourceType)) addRecord(records, memo.sourceType, memo.sourceId, state);
    state.actions.filter((item) => item.sourceType === "memo" && item.sourceId === sourceId).forEach((item) => addRecord(records, "action_item", item.id, state));
  }

  if (sourceType === "action_item") {
    const action = state.actions.find((item) => item.id === sourceId);
    if (action?.sourceType && action.sourceId && isRelationSourceType(action.sourceType)) addRecord(records, action.sourceType, action.sourceId, state);
  }

  if (sourceType === "meeting_agenda") {
    const item = state.meetingAgendaItems.find((agenda) => agenda.id === sourceId);
    if (item?.sourceType && item.sourceId && isRelationSourceType(item.sourceType)) addRecord(records, item.sourceType, item.sourceId, state);
    if (item?.linkedActionItemId) addRecord(records, "action_item", item.linkedActionItemId, state);
    if (item?.linkedMemoId) addRecord(records, "memo", item.linkedMemoId, state);
  }

  if (sourceType === "weekly_report") {
    const report = state.weeklyReports.find((item) => item.id === sourceId);
    report?.memoIds.forEach((id) => addRecord(records, "memo", id, state));
    report?.budgetLineIds.forEach((id) => addRecord(records, "budget_line", id, state));
    report?.launchNeedIds.forEach((id) => addRecord(records, "launch_need", id, state));
    report?.decisionIds.forEach((id) => addRecord(records, "launch_item", id, state));
  }

  return uniqueRecords(records.filter((item) => item.sourceId !== sourceId || item.sourceType !== sourceType));
}

export function getEntityDisplayName(sourceType: RelationSourceType, sourceId: string, state: RelationState) {
  const item = findSource(sourceType, sourceId, state);
  if (!item) return "Запись не найдена";
  if (sourceType === "launch_need") return (item as LaunchNeed).needItem;
  if (sourceType === "budget_line") return (item as BudgetLine).itemName;
  if (sourceType === "launch_item") return (item as LaunchEntity).title;
  if (sourceType === "memo") return `${(item as Memo).memoNumber} — ${(item as Memo).title}`;
  if (sourceType === "action_item") return (item as ActionItem).title;
  if (sourceType === "meeting_agenda") return (item as MeetingAgendaItem).title;
  return (item as WeeklyReport).title;
}

export function getEntityUrl(sourceType: RelationSourceType, sourceId: string, state?: RelationState) {
  if (sourceType === "launch_need") return `/launch-needs/${sourceId}`;
  if (sourceType === "budget_line") return `/budget/lines/${sourceId}`;
  if (sourceType === "memo") return `/memos/${sourceId}`;
  if (sourceType === "action_item") return `/actions/${sourceId}`;
  if (sourceType === "meeting_agenda") return "/meeting";
  if (sourceType === "weekly_report") return `/reports/${sourceId}`;
  const entity = state?.entities.find((item) => item.id === sourceId);
  return entity ? `/${entityTypeToRoute[entity.type]}/${sourceId}/edit` : "/dashboard";
}

export function createRelationLabel(sourceType: RelationSourceType) {
  const labels: Record<RelationSourceType, string> = {
    launch_need: "Потребность",
    budget_line: "Бюджетная строка",
    launch_item: "Вопрос запуска",
    memo: "Служебная записка",
    action_item: "Поручение",
    meeting_agenda: "Повестка",
    weekly_report: "Отчёт"
  };
  return labels[sourceType];
}

function addRecord(records: RelatedRecord[], sourceType: RelationSourceType, sourceId: string, state: RelationState) {
  const source = findSource(sourceType, sourceId, state);
  if (!source) return;
  const clientFields = getClientFields(source);
  records.push({
    sourceType,
    sourceId,
    label: createRelationLabel(sourceType),
    title: getEntityDisplayName(sourceType, sourceId, state),
    href: getEntityUrl(sourceType, sourceId, state),
    status: "status" in source ? String(source.status) : undefined,
    ...clientFields
  });
}

function getClientFields(source: NonNullable<ReturnType<typeof findSource>>) {
  return {
    forwardedToClient: "forwardedToClient" in source ? Boolean(source.forwardedToClient) : false,
    clientStatus: "clientStatus" in source ? source.clientStatus ?? null : null,
    clientResponse: "clientResponse" in source ? source.clientResponse ?? null : null,
    clientResponseAt: "clientResponseAt" in source ? source.clientResponseAt ?? null : null
  };
}

function findSource(sourceType: RelationSourceType, sourceId: string, state: RelationState) {
  if (sourceType === "launch_need") return state.launchNeeds.find((item) => item.id === sourceId);
  if (sourceType === "budget_line") return state.budgetLines.find((item) => item.id === sourceId);
  if (sourceType === "launch_item") return state.entities.find((item) => item.id === sourceId);
  if (sourceType === "memo") return state.memos.find((item) => item.id === sourceId);
  if (sourceType === "action_item") return state.actions.find((item) => item.id === sourceId);
  if (sourceType === "meeting_agenda") return state.meetingAgendaItems.find((item) => item.id === sourceId);
  return state.weeklyReports.find((item) => item.id === sourceId);
}

function isRelationSourceType(value: string): value is RelationSourceType {
  return ["launch_need", "budget_line", "launch_item", "memo", "action_item", "meeting_agenda", "weekly_report"].includes(value);
}

function uniqueRecords(records: RelatedRecord[]) {
  const seen = new Set<string>();
  return records.filter((item) => {
    const key = `${item.sourceType}:${item.sourceId}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
