import type { EntityType } from "@/lib/types";

export const entityTypeToRoute: Record<EntityType, string> = {
  blocker: "blockers",
  risk: "risks",
  decision: "decisions",
  "budget-change": "budget-changes",
  staffing: "staffing",
  department: "departments",
  document: "documents",
  contract: "contracts",
  procurement: "procurement",
  "contractor-note": "contractors"
};

export const editableEntityRoutes: Record<string, EntityType> = {
  blockers: "blocker",
  risks: "risk",
  decisions: "decision",
  "budget-changes": "budget-change",
  documents: "document",
  contracts: "contract",
  procurement: "procurement",
  contractors: "contractor-note"
};
