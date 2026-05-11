import type { LaunchEntity } from "@/lib/types";

const terminalStatuses = new Set(["Закрыто", "Снято"]);
const completedMemoStatuses = new Set(["Создана", "Сформирована", "Направлена", "Отправлена", "Закрыта"]);

export type LaunchItemFlags = {
  isOverdue: boolean;
  isCritical: boolean;
  needsOwnerAttention: boolean;
  needsMemo: boolean;
  dueSoon: boolean;
};

export function getLaunchItemFlags(entity: LaunchEntity, now = new Date()): LaunchItemFlags {
  const dueDate = new Date(`${entity.dueDate}T23:59:59`);
  const ownerActionRequired = entity.ownerActionRequired ?? entity.ownerRequest;
  const memoRequired = entity.memoRequired ?? entity.needsMemo;

  return {
    isOverdue: dueDate < now && !terminalStatuses.has(entity.status),
    isCritical: entity.riskLevel === "Критический",
    needsOwnerAttention: entity.status === "Ожидает собственника" || ownerActionRequired.trim().length > 0 || Boolean(entity.escalationRequired),
    needsMemo: memoRequired && !completedMemoStatuses.has(entity.memoStatus),
    dueSoon: dueDate >= now && dueDate.getTime() - now.getTime() <= 7 * 24 * 60 * 60 * 1000 && !terminalStatuses.has(entity.status)
  };
}

export function syncEntityDerivedFields(entity: LaunchEntity): LaunchEntity {
  const memoRequired = entity.memoRequired ?? entity.needsMemo;
  const ownerActionRequired = entity.ownerActionRequired ?? entity.ownerRequest;

  return {
    ...entity,
    memoRequired,
    needsMemo: memoRequired,
    ownerActionRequired,
    ownerDecision: entity.ownerDecision ?? "",
    ownerDecisionDate: entity.ownerDecisionDate ?? "",
    ownerDecisionComment: entity.ownerDecisionComment ?? "",
    uproRecommendation: entity.uproRecommendation ?? "",
    escalationRequired: entity.escalationRequired ?? false,
    escalationReason: entity.escalationReason ?? "",
    comments: entity.comments ?? []
  };
}

export function shouldRequireMemo(entity: Pick<LaunchEntity, "riskLevel" | "status" | "ownerRequest">) {
  return entity.riskLevel === "Критический" || entity.status.includes("Ожидает") || entity.ownerRequest.trim().length > 0;
}
