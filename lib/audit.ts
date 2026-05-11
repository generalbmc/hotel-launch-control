import type { AuditLog, LaunchEntity } from "@/lib/types";

const trackedEntityFields: Array<keyof LaunchEntity> = [
  "status",
  "riskLevel",
  "dueDate",
  "owner",
  "ownerActionRequired",
  "memoStatus",
  "ownerDecision",
  "ownerDecisionDate",
  "uproRecommendation",
  "escalationRequired"
];

const fieldLabels: Partial<Record<keyof LaunchEntity | string, string>> = {
  status: "status",
  riskLevel: "risk_level",
  dueDate: "due_date",
  owner: "responsible",
  ownerActionRequired: "owner_action_required",
  memoStatus: "memo_status",
  ownerDecision: "owner_decision",
  ownerDecisionDate: "owner_decision_date",
  uproRecommendation: "upro_recommendation",
  escalationRequired: "escalation_required",
  priority: "priority",
  responsible: "responsible"
};

export function buildEntityAuditLogs(before: LaunchEntity, after: LaunchEntity, comment?: string): AuditLog[] {
  return trackedEntityFields.flatMap((fieldName) => {
    const oldValue = String(before[fieldName] ?? "");
    const newValue = String(after[fieldName] ?? "");

    if (oldValue === newValue) {
      return [];
    }

    return [createAuditLog("launch_item", after.id, fieldLabels[fieldName] ?? fieldName, oldValue, newValue, comment)];
  });
}

export function createAuditLog(
  entityType: string,
  entityId: string,
  fieldName: string,
  oldValue: string,
  newValue: string,
  comment?: string
): AuditLog {
  return {
    id: `audit-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    entityType,
    entityId,
    fieldName,
    oldValue,
    newValue,
    changedBy: "UPRO GROUP",
    comment: comment ?? null,
    createdAt: new Date().toISOString()
  };
}
