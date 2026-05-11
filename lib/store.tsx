"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { buildEntityAuditLogs, createAuditLog } from "@/lib/audit";
import { seedBrandSettings, seedPropertySettings } from "@/lib/app-settings";
import {
  budgetLineActionLink,
  budgetLineInput,
  budgetAssumptionInput,
  budgetVersionInput,
  budgetLineMemoLink,
  budgetScenarioInput,
  buildBudgetLineFromEntity,
  createActionFromBudgetLine,
  createMemoFromBudgetLine,
  enrichBudgetLinesWithAccounts,
  getAllBudgetLines,
  seedBudgetAccounts,
  seedBudgetAssumptions,
  seedBudgetLines,
  seedBudgetScenarios,
  seedBudgetVersions,
  seedManagementFeeSettings,
  seedWinterModeSettings
} from "@/lib/budget";
import { buildClientCommunication, communicationDraftForSource, withClientFields, type ClientSourceType } from "@/lib/client-communications";
import { buildLaunchTemplateItems, launchTemplateTitles } from "@/lib/launch-template";
import {
  buildActionFromLaunchScenario,
  buildMemoFromLaunchScenario,
  launchScenarioInput,
  seedLaunchScenarios
} from "@/lib/launch-scenarios";
import {
  buildActionFromLaunchNeed,
  buildBudgetLineFromLaunchNeed,
  buildLaunchItemFromNeed,
  buildMemoFromLaunchNeed,
  launchNeedInput,
  normalizeLaunchNeed,
  seedLaunchNeeds
} from "@/lib/launch-needs";
import { createMemoFromEntity } from "@/lib/memo";
import { seedActions, seedDepartments, seedEntities, seedMemos, seedStaffing, seedWeeklyReportMemos, seedWeeklyReports } from "@/lib/seed";
import { outletInput, seedOutlets, seedStaffPlanPositions, staffPositionInput } from "@/lib/staff-plan";
import { shouldRequireMemo, syncEntityDerivedFields } from "@/lib/status";
import type {
  ActionItem,
  AuditLog,
  BudgetAccount,
  BudgetAssumption,
  BudgetLine,
  BudgetLineAction,
  BudgetLineMemo,
  BudgetScenario,
  BudgetVersion,
  BrandSettings,
  ClientStatus,
  Communication,
  DepartmentReadiness,
  EntityType,
  LaunchComment,
  LaunchEntity,
  LaunchScenario,
  LaunchNeed,
  MeetingAgendaItem,
  Memo,
  MeetingMinuteAction,
  MeetingMinuteMemo,
  NewOutletInput,
  NewActionItemInput,
  NewBudgetAssumptionInput,
  NewBudgetLineInput,
  NewBudgetScenarioInput,
  NewBudgetVersionInput,
  NewCommunicationInput,
  NewEntityInput,
  NewLaunchScenarioInput,
  NewLaunchNeedInput,
  NewMeetingAgendaItemInput,
  NewMeetingMinutesInput,
  NewResponsibilityItemInput,
  NewStaffPlanPositionInput,
  NewWeeklyReportInput,
  Outlet,
  PropertySettings,
  ResponsibilityItem,
  StaffReadiness,
  StaffPlanPosition,
  ManagementFeeSettings,
  TemplateCreateResult,
  WinterModeSettings,
  WeeklyReport,
  WeeklyReportMemo,
  MeetingMinutes
} from "@/lib/types";

type StoreState = {
  entities: LaunchEntity[];
  memos: Memo[];
  actions: ActionItem[];
  communications: Communication[];
  weeklyReports: WeeklyReport[];
  weeklyReportMemos: WeeklyReportMemo[];
  meetingMinutes: MeetingMinutes[];
  meetingMinuteMemos: MeetingMinuteMemo[];
  meetingMinuteActions: MeetingMinuteAction[];
  meetingAgendaItems: MeetingAgendaItem[];
  responsibilityItems: ResponsibilityItem[];
  launchScenarios: LaunchScenario[];
  auditLog: AuditLog[];
  departments: DepartmentReadiness[];
  staffing: StaffReadiness[];
  outlets: Outlet[];
  staffPlanPositions: StaffPlanPosition[];
  budgetScenarios: BudgetScenario[];
  budgetLines: BudgetLine[];
  budgetLineMemos: BudgetLineMemo[];
  budgetLineActions: BudgetLineAction[];
  budgetAccounts: BudgetAccount[];
  budgetVersions: BudgetVersion[];
  budgetAssumptions: BudgetAssumption[];
  launchNeeds: LaunchNeed[];
  managementFeeSettings: ManagementFeeSettings;
  winterModeSettings: WinterModeSettings;
  propertySettings: PropertySettings;
  brandSettings: BrandSettings;
};

type StoreContextValue = StoreState & {
  addEntity: (input: NewEntityInput) => LaunchEntity;
  updateEntity: (id: string, patch: Partial<LaunchEntity>) => void;
  addComment: (entityId: string, text: string) => void;
  generateMemo: (entityId: string) => Memo | null;
  createMemoFromEntityInput: (input: NewEntityInput) => { entity: LaunchEntity; memo: Memo; reusedMemo: boolean };
  updateMemo: (id: string, patch: Partial<Memo>) => void;
  addAction: (input: NewActionItemInput) => ActionItem;
  updateAction: (id: string, patch: Partial<ActionItem>) => void;
  addCommunication: (input: NewCommunicationInput) => Communication;
  updateCommunication: (id: string, patch: Partial<Communication>) => void;
  forwardToClient: (sourceType: ClientSourceType, sourceId: string) => void;
  updateClientResponse: (sourceType: ClientSourceType, sourceId: string, status: ClientStatus | string, response: string) => void;
  createCommunicationForSource: (sourceType: ClientSourceType, sourceId: string) => Communication | null;
  createActionFromMemo: (memoId: string) => ActionItem | null;
  createActionFromEntity: (entityId: string) => ActionItem | null;
  createLaunchItemsFromTemplate: (objectName: string) => TemplateCreateResult;
  clearTemplateItemsForObject: (objectName: string) => number;
  saveWeeklyReport: (input: NewWeeklyReportInput) => WeeklyReport;
  updateWeeklyReport: (id: string, patch: Partial<WeeklyReport>) => void;
  saveMeetingMinutes: (input: NewMeetingMinutesInput) => MeetingMinutes;
  updateMeetingMinutes: (id: string, patch: Partial<MeetingMinutes>) => void;
  addMeetingAgendaItem: (input: NewMeetingAgendaItemInput) => MeetingAgendaItem;
  updateMeetingAgendaItem: (id: string, patch: Partial<MeetingAgendaItem>) => void;
  removeMeetingAgendaItem: (id: string) => void;
  addAgendaFromSource: (sourceType: string, sourceId: string) => MeetingAgendaItem | null;
  createActionFromAgendaItem: (agendaItemId: string) => ActionItem | null;
  createMemoFromAgendaItem: (agendaItemId: string) => Memo | null;
  addResponsibilityItem: (input: NewResponsibilityItemInput) => ResponsibilityItem;
  updateResponsibilityItem: (id: string, patch: Partial<ResponsibilityItem>) => void;
  createResponsibilityFromSource: (sourceType: string, sourceId: string) => ResponsibilityItem | null;
  createActionFromResponsibility: (responsibilityItemId: string) => ActionItem | null;
  createEntityFromResponsibility: (responsibilityItemId: string) => LaunchEntity | null;
  createMemoFromResponsibility: (responsibilityItemId: string) => Memo | null;
  addLaunchScenario: (input: NewLaunchScenarioInput) => LaunchScenario;
  updateLaunchScenario: (id: string, patch: Partial<LaunchScenario>) => void;
  setActiveLaunchScenario: (id: string) => void;
  createMemoFromLaunchScenario: (scenarioId: string) => Memo | null;
  createActionFromLaunchScenario: (scenarioId: string) => ActionItem | null;
  addOutlet: (input: NewOutletInput) => Outlet;
  addStaffPlanPosition: (input: NewStaffPlanPositionInput) => StaffPlanPosition;
  addBudgetScenario: (input: NewBudgetScenarioInput) => BudgetScenario;
  updateBudgetScenario: (id: string, patch: Partial<BudgetScenario>) => void;
  addBudgetLine: (input: NewBudgetLineInput) => BudgetLine;
  updateBudgetLine: (id: string, patch: Partial<BudgetLine>) => void;
  deleteBudgetLine: (id: string) => void;
  createBudgetLineFromEntity: (entityId: string) => BudgetLine | null;
  createMemoFromBudgetLine: (budgetLineId: string) => Memo | null;
  createActionFromBudgetLine: (budgetLineId: string) => ActionItem | null;
  updateBudgetAccount: (id: string, patch: Partial<BudgetAccount>) => void;
  createBudgetVersionFromCurrent: (input: NewBudgetVersionInput) => BudgetVersion;
  updateBudgetVersion: (id: string, patch: Partial<BudgetVersion>) => void;
  addBudgetAssumption: (input: NewBudgetAssumptionInput) => BudgetAssumption;
  updateBudgetAssumption: (id: string, patch: Partial<BudgetAssumption>) => void;
  updateManagementFeeSettings: (patch: Partial<ManagementFeeSettings>) => void;
  updateWinterModeSettings: (patch: Partial<WinterModeSettings>) => void;
  addLaunchNeed: (input: NewLaunchNeedInput) => LaunchNeed;
  updateLaunchNeed: (id: string, patch: Partial<LaunchNeed>) => void;
  importLaunchNeeds: (inputs: NewLaunchNeedInput[]) => LaunchNeed[];
  createBudgetLineFromLaunchNeed: (launchNeedId: string) => BudgetLine | null;
  createLaunchItemFromLaunchNeed: (launchNeedId: string) => LaunchEntity | null;
  createMemoFromLaunchNeed: (launchNeedId: string) => Memo | null;
  createActionFromLaunchNeed: (launchNeedId: string) => ActionItem | null;
  updatePropertySettings: (patch: Partial<PropertySettings>) => void;
  completeProjectSetup: (patch: Partial<PropertySettings>) => void;
  updateBrandSettings: (patch: Partial<BrandSettings>) => void;
  exportState: () => StoreState;
  importState: (nextState: Partial<StoreState>) => void;
  clearLocalState: () => void;
  clearDemoDataForRealMode: () => void;
  hardResetAllData: () => void;
  restoreDemoSeed: () => void;
  clearDemoData: () => void;
  enableRealMode: (clearDemo: boolean) => void;
  getEntitiesByType: (type: EntityType) => LaunchEntity[];
  getAuditFor: (entityType: string, entityId: string) => AuditLog[];
};

const STORAGE_KEY = "hotel-launch-hq-state-v4";
const PREVIOUS_STORAGE_KEYS = ["hotel-launch-hq-state-v3", "hotel-launch-hq-state-v2", "hotel-launch-hq-state-v1"];

const initialState: StoreState = {
  entities: seedEntities.map((item) => syncEntityDerivedFields(withClientFields(item))),
  memos: seedMemos.map(withClientFields),
  actions: seedActions.map(withClientFields),
  communications: [],
  weeklyReports: seedWeeklyReports,
  weeklyReportMemos: seedWeeklyReportMemos,
  meetingMinutes: [],
  meetingMinuteMemos: [],
  meetingMinuteActions: [],
  meetingAgendaItems: [],
  responsibilityItems: [],
  launchScenarios: seedLaunchScenarios.map(withClientFields),
  auditLog: [],
  departments: seedDepartments,
  staffing: seedStaffing,
  outlets: seedOutlets,
  staffPlanPositions: seedStaffPlanPositions,
  budgetScenarios: seedBudgetScenarios,
  budgetLines: seedBudgetLines.map(withClientFields),
  budgetLineMemos: [],
  budgetLineActions: [],
  budgetAccounts: seedBudgetAccounts,
  budgetVersions: seedBudgetVersions,
  budgetAssumptions: seedBudgetAssumptions,
  launchNeeds: seedLaunchNeeds.map((item) => normalizeLaunchNeed(withClientFields(item))),
  managementFeeSettings: seedManagementFeeSettings,
  winterModeSettings: seedWinterModeSettings,
  propertySettings: seedPropertySettings,
  brandSettings: seedBrandSettings
};

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<StoreState>(initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) ?? PREVIOUS_STORAGE_KEYS.map((key) => window.localStorage.getItem(key)).find(Boolean);
    if (!stored) {
      if (window.sessionStorage.getItem("hotel-launch-hard-reset") === "true") {
        window.sessionStorage.removeItem("hotel-launch-hard-reset");
        setState(createRealModeState(initialState, { resetSettings: true }));
      }
      setHydrated(true);
      return;
    }

    try {
      setState(migrateState(JSON.parse(stored) as Partial<StoreState>));
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [hydrated, state]);

  const value = useMemo<StoreContextValue>(() => {
    const addEntity = (input: NewEntityInput) => {
      const timestamp = new Date().toISOString();
      const entity = buildNewEntity(input, timestamp);

      setState((current) => ({
        ...current,
        entities: [entity, ...current.entities]
      }));

      return entity;
    };

    const updateEntity = (id: string, patch: Partial<LaunchEntity>) => {
      setState((current) => ({
        ...current,
        entities: current.entities.map((entity) =>
          entity.id === id ? syncEntityDerivedFields({ ...entity, ...patch, updatedAt: new Date().toISOString() }) : entity
        ),
        auditLog: [
          ...current.auditLog,
          ...current.entities.flatMap((entity) => {
            if (entity.id !== id) {
              return [];
            }
            const after = syncEntityDerivedFields({ ...entity, ...patch, updatedAt: new Date().toISOString() });
            return buildEntityAuditLogs(entity, after);
          })
        ]
      }));
    };

    const addComment = (entityId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) {
        return;
      }

      const comment: LaunchComment = {
        id: `comment-${crypto.randomUUID()}`,
        author: "UPRO GROUP",
        text: trimmed,
        createdAt: new Date().toISOString()
      };

      setState((current) => ({
        ...current,
        entities: current.entities.map((entity) =>
          entity.id === entityId
            ? { ...entity, comments: [comment, ...(entity.comments ?? [])], updatedAt: new Date().toISOString() }
            : entity
        )
      }));
    };

    const generateMemo = (entityId: string) => {
      const entity = state.entities.find((item) => item.id === entityId);
      if (!entity) {
        return null;
      }

      const existing = state.memos.find((memo) => memo.sourceId === entityId);
      if (existing) {
        return existing;
      }

      const memo = withClientFields(createMemoFromEntity(entity, getNextMemoNumber(currentYear(), state.memos)));
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        entities: current.entities.map((item) =>
          item.id === entityId
            ? { ...item, needsMemo: true, memoRequired: true, memoStatus: "Создана", updatedAt: new Date().toISOString() }
            : item
        ),
        auditLog: [
          ...current.auditLog,
          createAuditLog("launch_item", entityId, "memo_status", entity.memoStatus, "Создана", "Служебная записка создана")
        ]
      }));

      return memo;
    };

    const createMemoFromEntityInput = (input: NewEntityInput) => {
      const timestamp = new Date().toISOString();
      const existing = state.entities.find((item) => item.type === input.type && item.title === input.title);
      const entity = syncEntityDerivedFields({
        ...(existing ?? buildNewEntity(input, timestamp)),
        ...input,
        memoRequired: true,
        needsMemo: true,
        memoStatus: "Создана",
        ownerActionRequired: input.ownerRequest,
        updatedAt: timestamp
      });
      const existingMemo = existing ? state.memos.find((memo) => memo.sourceId === existing.id) : undefined;
      const memo = existingMemo ?? withClientFields(createMemoFromEntity(entity, getNextMemoNumber(currentYear(), state.memos)));

      setState((current) => ({
        ...current,
        entities: existing
          ? current.entities.map((item) => (item.id === entity.id ? entity : item))
          : [entity, ...current.entities],
        memos: existingMemo ? current.memos : [memo, ...current.memos],
        auditLog: existingMemo
          ? current.auditLog
          : [
              ...current.auditLog,
              createAuditLog(
                "launch_item",
                entity.id,
                "memo_status",
                existing?.memoStatus ?? "Не требуется",
                "Создана",
                "Служебная записка по службе создана"
              )
            ]
      }));

      return { entity, memo, reusedMemo: Boolean(existingMemo) };
    };

    const updateMemo = (id: string, patch: Partial<Memo>) => {
      setState((current) => ({
        ...current,
        memos: current.memos.map((memo) => (memo.id === id ? { ...memo, ...patch, updatedAt: new Date().toISOString() } : memo)),
        entities: current.entities.map((entity) => {
          const memo = current.memos.find((item) => item.id === id);
          if (!memo || memo.sourceId !== entity.id || !patch.status) {
            return entity;
          }

          const memoStatus =
            patch.status === "Направлена" || patch.status === "Отправлена"
              ? "Направлена"
              : patch.status === "Закрыта"
                ? "Закрыта"
                : patch.status === "Ответ получен"
                  ? "Направлена"
                  : entity.memoStatus;

          return { ...entity, memoStatus, updatedAt: new Date().toISOString() };
        }),
        auditLog: [
          ...current.auditLog,
          ...current.memos.flatMap((memo) => {
            if (memo.id !== id || !patch.status || memo.status === patch.status) {
              return [];
            }
            return [createAuditLog("memo", id, "status", memo.status, patch.status, "Статус служебной записки изменен")];
          })
        ]
      }));
    };

    const addAction = (input: NewActionItemInput) => {
      const timestamp = new Date().toISOString();
      const action: ActionItem = withClientFields({
        id: `action-${crypto.randomUUID()}`,
        propertyId: "demo-sudak",
        createdAt: timestamp,
        updatedAt: timestamp,
        closedAt: input.status === "Закрыто" ? timestamp : null,
        ...input
      });

      setState((current) => ({
        ...current,
        actions: [action, ...current.actions]
      }));

      return action;
    };

    const updateAction = (id: string, patch: Partial<ActionItem>) => {
      setState((current) => ({
        ...current,
        actions: current.actions.map((action) =>
          action.id === id
            ? {
                ...action,
                ...patch,
                updatedAt: new Date().toISOString(),
                closedAt: getClosedAt(action.closedAt, patch.status)
              }
            : action
        ),
        auditLog: [
          ...current.auditLog,
          ...current.actions.flatMap((action) => {
            if (action.id !== id) {
              return [];
            }

            const after = { ...action, ...patch };
            return [
              ["status", action.status, after.status],
              ["due_date", action.dueDate, after.dueDate],
              ["responsible", action.responsible, after.responsible],
              ["priority", action.priority, after.priority]
            ].flatMap(([fieldName, oldValue, newValue]) =>
              oldValue !== newValue ? [createAuditLog("action_item", id, fieldName, String(oldValue), String(newValue))] : []
            );
          })
        ]
      }));
    };

    const addCommunication = (input: NewCommunicationInput) => {
      const item = buildClientCommunication(input, new Date().toISOString());
      setState((current) => ({ ...current, communications: [item, ...current.communications] }));
      return item;
    };

    const updateCommunication = (id: string, patch: Partial<Communication>) => {
      setState((current) => ({
        ...current,
        communications: current.communications.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        )
      }));
    };

    const forwardToClient = (sourceType: ClientSourceType, sourceId: string) => {
      const timestamp = new Date().toISOString();
      const patch = {
        forwardedToClient: true,
        clientForwardedAt: timestamp,
        clientForwardedBy: state.brandSettings.companyName || "UPRO GROUP",
        clientStatus: "Ожидает ответа"
      };

      setState((current) => ({
        ...current,
        entities: sourceType === "launch_item" ? current.entities.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.entities,
        launchNeeds: sourceType === "launch_need" ? current.launchNeeds.map((item) => item.id === sourceId ? normalizeLaunchNeed({ ...item, ...patch, updatedAt: timestamp }) : item) : current.launchNeeds,
        budgetLines: sourceType === "budget_line" ? current.budgetLines.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.budgetLines,
        memos: sourceType === "memo" ? current.memos.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.memos,
        actions: sourceType === "action_item" ? current.actions.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.actions,
        launchScenarios: sourceType === "launch_scenario" ? current.launchScenarios.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.launchScenarios,
        weeklyReports: sourceType === "weekly_report" ? current.weeklyReports.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.weeklyReports,
        meetingAgendaItems: sourceType === "meeting_agenda" ? current.meetingAgendaItems.map((item) => item.id === sourceId ? { ...item, ...patch, forwardToClient: true, updatedAt: timestamp } : item) : current.meetingAgendaItems
      }));
    };

    const updateClientResponse = (sourceType: ClientSourceType, sourceId: string, status: ClientStatus | string, response: string) => {
      const timestamp = new Date().toISOString();
      const patch = {
        clientStatus: status,
        clientResponse: response,
        clientResponseAt: timestamp,
        forwardedToClient: true
      };

      setState((current) => ({
        ...current,
        entities: sourceType === "launch_item" ? current.entities.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.entities,
        launchNeeds: sourceType === "launch_need" ? current.launchNeeds.map((item) => item.id === sourceId ? normalizeLaunchNeed({ ...item, ...patch, updatedAt: timestamp }) : item) : current.launchNeeds,
        budgetLines: sourceType === "budget_line" ? current.budgetLines.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.budgetLines,
        memos: sourceType === "memo" ? current.memos.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.memos,
        actions: sourceType === "action_item" ? current.actions.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.actions,
        launchScenarios: sourceType === "launch_scenario" ? current.launchScenarios.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.launchScenarios,
        weeklyReports: sourceType === "weekly_report" ? current.weeklyReports.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.weeklyReports,
        meetingAgendaItems: sourceType === "meeting_agenda" ? current.meetingAgendaItems.map((item) => item.id === sourceId ? { ...item, ...patch, updatedAt: timestamp } : item) : current.meetingAgendaItems
      }));
    };

    const createCommunicationForSource = (sourceType: ClientSourceType, sourceId: string) => {
      const allBudgetLines = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets);
      const source =
        sourceType === "launch_item" ? state.entities.find((item) => item.id === sourceId) :
        sourceType === "launch_need" ? state.launchNeeds.find((item) => item.id === sourceId) :
        sourceType === "budget_line" ? allBudgetLines.find((item) => item.id === sourceId) :
        sourceType === "memo" ? state.memos.find((item) => item.id === sourceId) :
        sourceType === "action_item" ? state.actions.find((item) => item.id === sourceId) :
        sourceType === "launch_scenario" ? state.launchScenarios.find((item) => item.id === sourceId) :
        sourceType === "meeting_agenda" ? state.meetingAgendaItems.find((item) => item.id === sourceId) :
        state.weeklyReports.find((item) => item.id === sourceId);

      if (!source) {
        return null;
      }

      const existing = state.communications.find((item) => item.sourceType === sourceType && item.sourceId === sourceId && item.status === "Черновик");
      if (existing) {
        return existing;
      }

      const communication = buildClientCommunication(
        communicationDraftForSource({
          sourceType,
          source,
          recipientName: state.propertySettings.ownerCustomer,
          recipientEmail: state.brandSettings.email
        }),
        new Date().toISOString()
      );

      setState((current) => ({ ...current, communications: [communication, ...current.communications] }));
      return communication;
    };

    const createActionFromMemo = (memoId: string) => {
      const memo = state.memos.find((item) => item.id === memoId);
      if (!memo) {
        return null;
      }

      const existing = state.actions.find((action) => action.sourceType === "memo" && action.sourceId === memo.id);
      if (existing) {
        return existing;
      }

      const action: ActionItem = withClientFields({
        id: `action-${crypto.randomUUID()}`,
        propertyId: "demo-sudak",
        sourceType: "memo",
        sourceId: memo.id,
        title: memo.title,
        description: memo.ownerRequest,
        responsible: memo.recipient,
        coResponsible: memo.sender,
        dueDate: memo.responseDueDate,
        status: "Новое",
        priority: memo.type.includes("крит") || memo.type.includes("риске") ? "Критический" : "Высокий",
        openingDateImpact: memo.openingDateImpact,
        comment: `Создано из служебной записки ${memo.memoNumber}.`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        closedAt: null
      });

      setState((current) => ({
        ...current,
        actions: [action, ...current.actions]
      }));

      return action;
    };

    const createActionFromEntity = (entityId: string) => {
      const entity = state.entities.find((item) => item.id === entityId);
      if (!entity) {
        return null;
      }

      const existing = state.actions.find((action) => action.sourceType === entity.type && action.sourceId === entity.id);
      if (existing) {
        return existing;
      }

      const action: ActionItem = withClientFields({
        id: `action-${crypto.randomUUID()}`,
        propertyId: "demo-sudak",
        sourceType: entity.type,
        sourceId: entity.id,
        title: entity.title,
        description: entity.ownerActionRequired || entity.description,
        responsible: entity.owner,
        coResponsible: entity.coOwner,
        dueDate: entity.dueDate,
        status: entity.status === "Ожидает собственника" ? "Ожидает собственника" : "Новое",
        priority: entity.riskLevel,
        openingDateImpact: entity.openingDateImpact,
        comment: `Создано из карточки вопроса запуска: ${entity.section}.`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        closedAt: null
      });

      setState((current) => ({
        ...current,
        actions: [action, ...current.actions]
      }));

      return action;
    };

    const createLaunchItemsFromTemplate = (objectName: string) => {
      const timestamp = new Date().toISOString();
      const existingKeys = new Set(state.entities.map((item) => `${item.object}::${item.title}`.toLowerCase()));
      const templateInputs = buildLaunchTemplateItems();
      const alreadyHadTemplate = state.entities.some((item) => item.object === objectName && launchTemplateTitles.includes(item.title));
      const items = templateInputs
        .filter((input) => !existingKeys.has(`${objectName}::${input.title}`.toLowerCase()))
        .map((input) => {
          const memoRequired = shouldRequireMemo(input);
          return syncEntityDerivedFields(withClientFields({
            ...input,
            id: `template-${crypto.randomUUID()}`,
            object: objectName,
            memoRequired,
            needsMemo: memoRequired,
            memoStatus: memoRequired ? "Нужна" : "Не требуется",
            ownerActionRequired: input.ownerRequest,
            todayStatus: "",
            todayUpdate: "",
            nextStep: "",
            lastUpdatedBy: "",
            lastStatusUpdateAt: "",
            ownerDecision: "",
            ownerDecisionDate: "",
            ownerDecisionComment: "",
            uproRecommendation: "",
            escalationRequired: false,
            escalationReason: "",
            comments: [],
            createdAt: timestamp,
            updatedAt: timestamp,
          }));
        });

      setState((current) => ({
        ...current,
        entities: [...items, ...current.entities]
      }));

      return {
        createdCount: items.length,
        skippedCount: templateInputs.length - items.length,
        alreadyHadTemplate
      };
    };

    const clearTemplateItemsForObject = (objectName: string) => {
      const idsToDelete = new Set(
        state.entities
          .filter((item) => item.object === objectName && launchTemplateTitles.includes(item.title))
          .map((item) => item.id)
      );

      if (!idsToDelete.size) {
        return 0;
      }

      setState((current) => ({
        ...current,
        entities: current.entities.filter((item) => !idsToDelete.has(item.id)),
        memos: current.memos.filter((memo) => !idsToDelete.has(memo.sourceId)),
        actions: current.actions.filter((action) => !action.sourceId || !idsToDelete.has(action.sourceId))
      }));

      return idsToDelete.size;
    };

    const saveWeeklyReport = (input: NewWeeklyReportInput) => {
      const timestamp = new Date().toISOString();
      const reportNumber = input.reportNumber && !input.reportNumber.includes("предпросмотр")
        ? input.reportNumber
        : getNextWeeklyReportNumber(new Date().getFullYear(), state.weeklyReports);
      const report: WeeklyReport = withClientFields({
        ...input,
        id: `weekly-${crypto.randomUUID()}`,
        propertyId: "demo-sudak",
        reportNumber,
        memoIds: input.memoIds ?? [],
        budgetLineIds: input.budgetLineIds ?? [],
        launchNeedIds: input.launchNeedIds ?? [],
        decisionIds: input.decisionIds ?? [],
        reportType: input.reportType ?? "Еженедельный отчёт руководителя открытия",
        createdAt: timestamp,
        updatedAt: timestamp
      });
      const links: WeeklyReportMemo[] = report.memoIds.map((memoId) => ({
        id: `weekly-report-memo-${crypto.randomUUID()}`,
        weeklyReportId: report.id,
        memoId,
        createdAt: timestamp
      }));

      setState((current) => ({
        ...current,
        weeklyReports: [report, ...current.weeklyReports],
        weeklyReportMemos: [...links, ...current.weeklyReportMemos]
      }));

      return report;
    };

    const updateWeeklyReport = (id: string, patch: Partial<WeeklyReport>) => {
      setState((current) => ({
        ...current,
        weeklyReports: current.weeklyReports.map((report) =>
          report.id === id ? { ...report, ...patch, updatedAt: new Date().toISOString() } : report
        )
      }));
    };

    const saveMeetingMinutes = (input: NewMeetingMinutesInput) => {
      const timestamp = new Date().toISOString();
      const minuteNumber = input.minuteNumber && !input.minuteNumber.includes("предпросмотр")
        ? input.minuteNumber
        : getNextMeetingMinutesNumber(new Date().getFullYear(), state.meetingMinutes);
      const minutes: MeetingMinutes = {
        ...input,
        id: `meeting-minutes-${crypto.randomUUID()}`,
        propertyId: "demo-sudak",
        minuteNumber,
        sentAt: null,
        closedAt: null,
        approvedBy: "",
        ownerDecisions: input.ownerDecisions ?? input.decisions,
        uproPosition: input.uproPosition ?? "",
        createdAt: timestamp,
        updatedAt: timestamp
      };
      const memoLinks: MeetingMinuteMemo[] = (input.memoIds ?? []).map((memoId) => ({
        id: `meeting-minute-memo-${crypto.randomUUID()}`,
        meetingMinuteId: minutes.id,
        memoId,
        createdAt: timestamp
      }));
      const actionLinks: MeetingMinuteAction[] = (input.actionItemIds ?? []).map((actionItemId) => ({
        id: `meeting-minute-action-${crypto.randomUUID()}`,
        meetingMinuteId: minutes.id,
        actionItemId,
        createdAt: timestamp
      }));

      setState((current) => ({
        ...current,
        meetingMinutes: [minutes, ...current.meetingMinutes],
        meetingMinuteMemos: [...memoLinks, ...current.meetingMinuteMemos],
        meetingMinuteActions: [...actionLinks, ...current.meetingMinuteActions]
      }));

      return minutes;
    };

    const updateMeetingMinutes = (id: string, patch: Partial<MeetingMinutes>) => {
      setState((current) => ({
        ...current,
        meetingMinutes: current.meetingMinutes.map((minutes) =>
          minutes.id === id
            ? {
                ...minutes,
                ...patch,
                updatedAt: new Date().toISOString(),
                sentAt: patch.status === "Направлен" ? patch.sentAt ?? minutes.sentAt ?? new Date().toISOString() : patch.sentAt ?? minutes.sentAt,
                closedAt: patch.status === "Закрыт" ? patch.closedAt ?? minutes.closedAt ?? new Date().toISOString() : patch.closedAt ?? minutes.closedAt
              }
            : minutes
        )
      }));
    };

    const addMeetingAgendaItem = (input: NewMeetingAgendaItemInput) => {
      const item = buildMeetingAgendaItem(input, new Date().toISOString());
      setState((current) => ({ ...current, meetingAgendaItems: [item, ...current.meetingAgendaItems] }));
      return item;
    };

    const updateMeetingAgendaItem = (id: string, patch: Partial<MeetingAgendaItem>) => {
      setState((current) => ({
        ...current,
        meetingAgendaItems: current.meetingAgendaItems.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        )
      }));
    };

    const removeMeetingAgendaItem = (id: string) => {
      setState((current) => ({ ...current, meetingAgendaItems: current.meetingAgendaItems.filter((item) => item.id !== id) }));
    };

    const addAgendaFromSource = (sourceType: string, sourceId: string) => {
      const input = agendaInputFromSource(sourceType, sourceId, state);
      if (!input) {
        return null;
      }
      const existing = state.meetingAgendaItems.find((item) => item.sourceType === sourceType && item.sourceId === sourceId);
      if (existing) {
        return existing;
      }
      const item = buildMeetingAgendaItem(input, new Date().toISOString());
      setState((current) => ({ ...current, meetingAgendaItems: [item, ...current.meetingAgendaItems] }));
      return item;
    };

    const createActionFromAgendaItem = (agendaItemId: string) => {
      const agendaItem = state.meetingAgendaItems.find((item) => item.id === agendaItemId);
      if (!agendaItem) {
        return null;
      }
      const existing = agendaItem.linkedActionItemId ? state.actions.find((action) => action.id === agendaItem.linkedActionItemId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const action = withClientFields(buildActionFromAgendaItem(agendaItem, timestamp));
      setState((current) => ({
        ...current,
        actions: [action, ...current.actions],
        meetingAgendaItems: current.meetingAgendaItems.map((item) =>
          item.id === agendaItem.id ? { ...item, linkedActionItemId: action.id, createActionRequired: false, updatedAt: timestamp } : item
        )
      }));
      return action;
    };

    const createMemoFromAgendaItem = (agendaItemId: string) => {
      const agendaItem = state.meetingAgendaItems.find((item) => item.id === agendaItemId);
      if (!agendaItem) {
        return null;
      }
      const existing = agendaItem.linkedMemoId ? state.memos.find((memo) => memo.id === agendaItem.linkedMemoId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const memo = withClientFields(buildMemoFromAgendaItem(agendaItem, getNextMemoNumber(currentYear(), state.memos), timestamp));
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        meetingAgendaItems: current.meetingAgendaItems.map((item) =>
          item.id === agendaItem.id ? { ...item, linkedMemoId: memo.id, createMemoRequired: false, updatedAt: timestamp } : item
        )
      }));
      return memo;
    };

    const addResponsibilityItem = (input: NewResponsibilityItemInput) => {
      const item = buildResponsibilityItem(input, new Date().toISOString());
      setState((current) => ({ ...current, responsibilityItems: [item, ...current.responsibilityItems] }));
      return item;
    };

    const updateResponsibilityItem = (id: string, patch: Partial<ResponsibilityItem>) => {
      setState((current) => ({
        ...current,
        responsibilityItems: current.responsibilityItems.map((item) =>
          item.id === id ? { ...item, ...patch, updatedAt: new Date().toISOString() } : item
        )
      }));
    };

    const createResponsibilityFromSource = (sourceType: string, sourceId: string) => {
      const input = responsibilityInputFromSource(sourceType, sourceId, state);
      if (!input) {
        return null;
      }
      const existing = state.responsibilityItems.find((item) => item.sourceType === sourceType && item.sourceId === sourceId);
      if (existing) {
        return existing;
      }
      const item = buildResponsibilityItem(input, new Date().toISOString());
      setState((current) => ({ ...current, responsibilityItems: [item, ...current.responsibilityItems] }));
      return item;
    };

    const createActionFromResponsibility = (responsibilityItemId: string) => {
      const responsibility = state.responsibilityItems.find((item) => item.id === responsibilityItemId);
      if (!responsibility) {
        return null;
      }
      const existing = responsibility.linkedActionItemId ? state.actions.find((action) => action.id === responsibility.linkedActionItemId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const action = withClientFields(buildActionFromResponsibility(responsibility, timestamp));
      setState((current) => ({
        ...current,
        actions: [action, ...current.actions],
        responsibilityItems: current.responsibilityItems.map((item) =>
          item.id === responsibility.id ? { ...item, linkedActionItemId: action.id, updatedAt: timestamp } : item
        )
      }));
      return action;
    };

    const createEntityFromResponsibility = (responsibilityItemId: string) => {
      const responsibility = state.responsibilityItems.find((item) => item.id === responsibilityItemId);
      if (!responsibility) {
        return null;
      }
      const existing = responsibility.linkedLaunchItemId ? state.entities.find((entity) => entity.id === responsibility.linkedLaunchItemId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const entity = buildNewEntity({
        type: "decision",
        section: responsibility.direction || "Матрица ответственности",
        title: responsibility.question,
        description: responsibility.comment || "Вопрос создан из матрицы ответственности.",
        status: "В работе",
        riskLevel: "Средний",
        openingDateImpact: "Неопределённость ответственности может повлиять на темп подготовки объекта к открытию.",
        financialImpact: "Финансовое влияние требует уточнения.",
        operationalRisks: "Риск задержки исполнения из-за незафиксированных ролей.",
        owner: responsibility.responsible || "UPRO GROUP",
        coOwner: responsibility.approver || "",
        dueDate: new Date().toISOString().slice(0, 10),
        ownerRequest: responsibility.customerRole === "согласует" || responsibility.customerRole === "отвечает" ? "Подтвердить роль заказчика / собственника по вопросу." : "",
        uproPosition: "UPRO GROUP считает необходимым закрепить ответственность до ближайшего штаба запуска.",
        departmentName: responsibility.direction
      }, timestamp);
      setState((current) => ({
        ...current,
        entities: [entity, ...current.entities],
        responsibilityItems: current.responsibilityItems.map((item) =>
          item.id === responsibility.id ? { ...item, linkedLaunchItemId: entity.id, updatedAt: timestamp } : item
        )
      }));
      return entity;
    };

    const createMemoFromResponsibility = (responsibilityItemId: string) => {
      const responsibility = state.responsibilityItems.find((item) => item.id === responsibilityItemId);
      if (!responsibility) {
        return null;
      }
      const existing = responsibility.linkedMemoId ? state.memos.find((memo) => memo.id === responsibility.linkedMemoId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const memo = withClientFields(buildMemoFromResponsibility(responsibility, getNextMemoNumber(currentYear(), state.memos), timestamp));
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        responsibilityItems: current.responsibilityItems.map((item) =>
          item.id === responsibility.id ? { ...item, linkedMemoId: memo.id, updatedAt: timestamp } : item
        )
      }));
      return memo;
    };

    const addLaunchScenario = (input: NewLaunchScenarioInput) => {
      const scenario = withClientFields(launchScenarioInput(input, new Date().toISOString()));
      setState((current) => ({
        ...current,
        launchScenarios: input.isActive
          ? [scenario, ...current.launchScenarios.map((item) => ({ ...item, isActive: false, status: item.status === "Активный" ? "Черновик" : item.status }))]
          : [scenario, ...current.launchScenarios]
      }));
      return scenario;
    };

    const updateLaunchScenario = (id: string, patch: Partial<LaunchScenario>) => {
      setState((current) => ({
        ...current,
        launchScenarios: current.launchScenarios.map((scenario) =>
          scenario.id === id ? { ...scenario, ...patch, updatedAt: new Date().toISOString() } : scenario
        )
      }));
    };

    const setActiveLaunchScenario = (id: string) => {
      setState((current) => ({
        ...current,
        launchScenarios: current.launchScenarios.map((scenario) =>
          scenario.id === id
            ? { ...scenario, isActive: true, status: "Активный", updatedAt: new Date().toISOString() }
            : { ...scenario, isActive: false, status: scenario.status === "Активный" ? "Черновик" : scenario.status, updatedAt: new Date().toISOString() }
        )
      }));
    };

    const createMemoFromLaunchScenario = (scenarioId: string) => {
      const scenario = state.launchScenarios.find((item) => item.id === scenarioId);
      if (!scenario) {
        return null;
      }
      const existing = scenario.linkedMemoId ? state.memos.find((memo) => memo.id === scenario.linkedMemoId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const memo = withClientFields(buildMemoFromLaunchScenario(scenario, getNextMemoNumber(currentYear(), state.memos)));
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        launchScenarios: current.launchScenarios.map((item) =>
          item.id === scenario.id ? { ...item, linkedMemoId: memo.id, customerDecisionRequired: true, updatedAt: timestamp } : item
        )
      }));
      return memo;
    };

    const createActionFromLaunchScenario = (scenarioId: string) => {
      const scenario = state.launchScenarios.find((item) => item.id === scenarioId);
      if (!scenario) {
        return null;
      }
      const existing = scenario.linkedActionItemId ? state.actions.find((action) => action.id === scenario.linkedActionItemId) : undefined;
      if (existing) {
        return existing;
      }
      const timestamp = new Date().toISOString();
      const action = withClientFields(buildActionFromLaunchScenario(scenario));
      setState((current) => ({
        ...current,
        actions: [action, ...current.actions],
        launchScenarios: current.launchScenarios.map((item) =>
          item.id === scenario.id ? { ...item, linkedActionItemId: action.id, updatedAt: timestamp } : item
        )
      }));
      return action;
    };

    const addOutlet = (input: NewOutletInput) => {
      const outlet = outletInput(input, new Date().toISOString());
      setState((current) => ({ ...current, outlets: [outlet, ...current.outlets] }));
      return outlet;
    };

    const addStaffPlanPosition = (input: NewStaffPlanPositionInput) => {
      const position = staffPositionInput(input, new Date().toISOString());
      setState((current) => ({ ...current, staffPlanPositions: [position, ...current.staffPlanPositions] }));
      return position;
    };

    const addBudgetScenario = (input: NewBudgetScenarioInput) => {
      const scenario = budgetScenarioInput(input, new Date().toISOString());
      setState((current) => ({ ...current, budgetScenarios: [scenario, ...current.budgetScenarios] }));
      return scenario;
    };

    const updateBudgetScenario = (id: string, patch: Partial<BudgetScenario>) => {
      setState((current) => ({
        ...current,
        budgetScenarios: current.budgetScenarios.map((scenario) =>
          scenario.id === id ? { ...scenario, ...patch, updatedAt: new Date().toISOString() } : scenario
        )
      }));
    };

    const addBudgetLine = (input: NewBudgetLineInput) => {
      const line = withClientFields(budgetLineInput(input, new Date().toISOString()));
      setState((current) => ({ ...current, budgetLines: [line, ...current.budgetLines] }));
      return line;
    };

    const updateBudgetLine = (id: string, patch: Partial<BudgetLine>) => {
      setState((current) => ({
        ...current,
        budgetLines: current.budgetLines.map((line) =>
          line.id === id ? { ...line, ...patch, updatedAt: new Date().toISOString() } : line
        )
      }));
    };

    const deleteBudgetLine = (id: string) => {
      setState((current) => ({
        ...current,
        budgetLines: current.budgetLines.filter((line) => line.id !== id),
        budgetLineMemos: current.budgetLineMemos.filter((link) => link.budgetLineId !== id),
        budgetLineActions: current.budgetLineActions.filter((link) => link.budgetLineId !== id),
        launchNeeds: current.launchNeeds.map((need) =>
          need.linkedBudgetLineId === id
            ? normalizeLaunchNeed({ ...need, linkedBudgetLineId: null, updatedAt: new Date().toISOString() })
            : need
        )
      }));
    };

    const createBudgetLineFromEntity = (entityId: string) => {
      const entity = state.entities.find((item) => item.id === entityId);
      if (!entity) {
        return null;
      }

      const existing = state.budgetLines.find((line) => line.sourceId === entity.id && line.sourceType !== "staff_plan");
      if (existing) {
        return existing;
      }

      const line = withClientFields(buildBudgetLineFromEntity(entity, new Date().toISOString()));
      setState((current) => ({ ...current, budgetLines: [line, ...current.budgetLines] }));
      return line;
    };

    const createBudgetMemo = (budgetLineId: string) => {
      const line = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets).find((item) => item.id === budgetLineId);
      if (!line) {
        return null;
      }

      const existingLink = state.budgetLineMemos.find((item) => item.budgetLineId === budgetLineId);
      const existingMemo = existingLink ? state.memos.find((memo) => memo.id === existingLink.memoId) : undefined;
      if (existingMemo) {
        return existingMemo;
      }

      const timestamp = new Date().toISOString();
      const memo = withClientFields(createMemoFromBudgetLine(line, getNextMemoNumber(currentYear(), state.memos)));
      const link = budgetLineMemoLink(line.id, memo.id, timestamp);
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        budgetLineMemos: [link, ...current.budgetLineMemos],
        budgetLines: current.budgetLines.map((item) =>
          item.id === budgetLineId ? { ...item, status: item.status === "Черновик" ? "На согласовании" : item.status, ownerDecisionRequired: true, updatedAt: timestamp } : item
        )
      }));
      return memo;
    };

    const createBudgetAction = (budgetLineId: string) => {
      const line = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets).find((item) => item.id === budgetLineId);
      if (!line) {
        return null;
      }

      const existingLink = state.budgetLineActions.find((item) => item.budgetLineId === budgetLineId);
      const existingAction = existingLink ? state.actions.find((action) => action.id === existingLink.actionItemId) : undefined;
      if (existingAction) {
        return existingAction;
      }

      const timestamp = new Date().toISOString();
      const action = withClientFields(createActionFromBudgetLine(line));
      const link = budgetLineActionLink(line.id, action.id, timestamp);
      setState((current) => ({
        ...current,
        actions: [action, ...current.actions],
        budgetLineActions: [link, ...current.budgetLineActions]
      }));
      return action;
    };

    const updateBudgetAccount = (id: string, patch: Partial<BudgetAccount>) => {
      setState((current) => ({
        ...current,
        budgetAccounts: current.budgetAccounts.map((account) =>
          account.id === id ? { ...account, ...patch, updatedAt: new Date().toISOString() } : account
        )
      }));
    };

    const createBudgetVersionFromCurrent = (input: NewBudgetVersionInput) => {
      const timestamp = new Date().toISOString();
      const version = budgetVersionInput(input, timestamp, state.budgetVersions);
      const currentLines = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets);
      const versionLines = currentLines.map((line) => ({
        ...line,
        id: `budget-version-line-${crypto.randomUUID()}`,
        budgetVersionId: version.id,
        createdAt: timestamp,
        updatedAt: timestamp
      }));

      setState((current) => ({
        ...current,
        budgetVersions: [version, ...current.budgetVersions],
        budgetLines: [...versionLines, ...current.budgetLines]
      }));
      return version;
    };

    const updateBudgetVersion = (id: string, patch: Partial<BudgetVersion>) => {
      setState((current) => ({
        ...current,
        budgetVersions: current.budgetVersions.map((version) =>
          version.id === id
            ? {
                ...version,
                ...patch,
                updatedAt: new Date().toISOString(),
                approvedAt: patch.status === "Утверждена" ? patch.approvedAt ?? version.approvedAt ?? new Date().toISOString() : patch.approvedAt ?? version.approvedAt
              }
            : version
        )
      }));
    };

    const addBudgetAssumption = (input: NewBudgetAssumptionInput) => {
      const assumption = budgetAssumptionInput(input, new Date().toISOString());
      setState((current) => ({ ...current, budgetAssumptions: [assumption, ...current.budgetAssumptions] }));
      return assumption;
    };

    const updateBudgetAssumption = (id: string, patch: Partial<BudgetAssumption>) => {
      setState((current) => ({
        ...current,
        budgetAssumptions: current.budgetAssumptions.map((assumption) =>
          assumption.id === id ? { ...assumption, ...patch, updatedAt: new Date().toISOString() } : assumption
        )
      }));
    };

    const updateManagementFeeSettings = (patch: Partial<ManagementFeeSettings>) => {
      setState((current) => ({ ...current, managementFeeSettings: { ...current.managementFeeSettings, ...patch } }));
    };

    const updateWinterModeSettings = (patch: Partial<WinterModeSettings>) => {
      setState((current) => ({ ...current, winterModeSettings: { ...current.winterModeSettings, ...patch } }));
    };

    const addLaunchNeed = (input: NewLaunchNeedInput) => {
      const item = normalizeLaunchNeed(withClientFields(launchNeedInput(input, new Date().toISOString())));
      setState((current) => ({ ...current, launchNeeds: [item, ...current.launchNeeds] }));
      return item;
    };

    const importLaunchNeeds = (inputs: NewLaunchNeedInput[]) => {
      const timestamp = new Date().toISOString();
      const items = inputs.filter((input) => input.needItem.trim()).map((input) => normalizeLaunchNeed(withClientFields(launchNeedInput(input, timestamp))));
      setState((current) => ({ ...current, launchNeeds: [...items, ...current.launchNeeds] }));
      return items;
    };

    const updateLaunchNeed = (id: string, patch: Partial<LaunchNeed>) => {
      setState((current) => ({
        ...current,
        launchNeeds: current.launchNeeds.map((item) =>
          item.id === id ? normalizeLaunchNeed({ ...item, ...patch, updatedAt: new Date().toISOString() }) : item
        )
      }));
    };

    const createBudgetLineFromLaunchNeed = (launchNeedId: string) => {
      const launchNeed = state.launchNeeds.find((item) => item.id === launchNeedId);
      if (!launchNeed) {
        return null;
      }
      const existing = state.budgetLines.find((line) => line.sourceType === "launch_need" && line.sourceId === launchNeed.id);
      if (existing) {
        return existing;
      }

      const timestamp = new Date().toISOString();
      const line = withClientFields(buildBudgetLineFromLaunchNeed(launchNeed, timestamp));
      setState((current) => ({
        ...current,
        budgetLines: [line, ...current.budgetLines],
        launchNeeds: current.launchNeeds.map((item) =>
          item.id === launchNeed.id ? { ...item, linkedBudgetLineId: line.id, updatedAt: timestamp } : item
        )
      }));
      return line;
    };

    const createLaunchItemFromLaunchNeed = (launchNeedId: string) => {
      const launchNeed = state.launchNeeds.find((item) => item.id === launchNeedId);
      if (!launchNeed) {
        return null;
      }
      const existing = launchNeed.linkedLaunchItemId ? state.entities.find((item) => item.id === launchNeed.linkedLaunchItemId) : undefined;
      if (existing) {
        return existing;
      }

      const timestamp = new Date().toISOString();
      const entity = syncEntityDerivedFields(withClientFields(buildLaunchItemFromNeed(launchNeed, timestamp)));
      setState((current) => ({
        ...current,
        entities: [entity, ...current.entities],
        launchNeeds: current.launchNeeds.map((item) =>
          item.id === launchNeed.id ? { ...item, linkedLaunchItemId: entity.id, updatedAt: timestamp } : item
        )
      }));
      return entity;
    };

    const createMemoFromLaunchNeed = (launchNeedId: string) => {
      const launchNeed = state.launchNeeds.find((item) => item.id === launchNeedId);
      if (!launchNeed) {
        return null;
      }
      const existing = launchNeed.linkedMemoId ? state.memos.find((memo) => memo.id === launchNeed.linkedMemoId) : undefined;
      if (existing) {
        return existing;
      }

      const timestamp = new Date().toISOString();
      const memo = withClientFields(buildMemoFromLaunchNeed(launchNeed, getNextMemoNumber(currentYear(), state.memos)));
      setState((current) => ({
        ...current,
        memos: [memo, ...current.memos],
        launchNeeds: current.launchNeeds.map((item) =>
          item.id === launchNeed.id ? { ...item, linkedMemoId: memo.id, ownerDecisionRequired: true, updatedAt: timestamp } : item
        )
      }));
      return memo;
    };

    const createActionFromLaunchNeed = (launchNeedId: string) => {
      const launchNeed = state.launchNeeds.find((item) => item.id === launchNeedId);
      if (!launchNeed) {
        return null;
      }
      const existing = launchNeed.linkedActionItemId ? state.actions.find((action) => action.id === launchNeed.linkedActionItemId) : undefined;
      if (existing) {
        return existing;
      }

      const timestamp = new Date().toISOString();
      const action = withClientFields(buildActionFromLaunchNeed(launchNeed));
      setState((current) => ({
        ...current,
        actions: [action, ...current.actions],
        launchNeeds: current.launchNeeds.map((item) =>
          item.id === launchNeed.id ? { ...item, linkedActionItemId: action.id, updatedAt: timestamp } : item
        )
      }));
      return action;
    };

    const updatePropertySettings = (patch: Partial<PropertySettings>) => {
      setState((current) => ({ ...current, propertySettings: { ...current.propertySettings, ...patch } }));
    };

    const completeProjectSetup = (patch: Partial<PropertySettings>) => {
      const base = (!state.propertySettings.realMode || !state.propertySettings.demoSeedDisabled)
        ? createRealModeState(state)
        : state;
      const next = {
        ...base,
        propertySettings: {
          ...base.propertySettings,
          ...patch,
          setupCompleted: true,
          realMode: true,
          demoSeedDisabled: true
        }
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setState(next);
    };

    const updateBrandSettings = (patch: Partial<BrandSettings>) => {
      setState((current) => ({ ...current, brandSettings: { ...current.brandSettings, ...patch } }));
    };

    const exportState = () => state;

    const importState = (nextState: Partial<StoreState>) => {
      setState(migrateState(nextState));
    };

    const clearLocalState = () => {
      window.localStorage.removeItem(STORAGE_KEY);
      PREVIOUS_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
      setState(createRealModeState(initialState, { resetSettings: true }));
    };

    const restoreDemoSeed = () => {
      setState(createDemoState());
    };

    const clearDemoDataForRealMode = () => {
      setState((current) => createRealModeState(current));
    };

    const hardResetAllData = () => {
      window.localStorage.removeItem(STORAGE_KEY);
      PREVIOUS_STORAGE_KEYS.forEach((key) => window.localStorage.removeItem(key));
      window.sessionStorage.setItem("hotel-launch-hard-reset", "true");
      window.location.reload();
    };

    const clearDemoData = () => {
      clearDemoDataForRealMode();
    };

    const enableRealMode = (clearDemo: boolean) => {
      setState((current) => clearDemo ? createRealModeState(current) : createRealModeState(current));
    };

    const getEntitiesByType = (type: EntityType) => state.entities.filter((entity) => entity.type === type);
    const getAuditFor = (entityType: string, entityId: string) =>
      state.auditLog
        .filter((item) => item.entityType === entityType && item.entityId === entityId)
        .toSorted((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime());

    return {
      ...state,
      addEntity,
      updateEntity,
      addComment,
      generateMemo,
      createMemoFromEntityInput,
      updateMemo,
      addAction,
      updateAction,
      addCommunication,
      updateCommunication,
      forwardToClient,
      updateClientResponse,
      createCommunicationForSource,
      createActionFromMemo,
      createActionFromEntity,
      createLaunchItemsFromTemplate,
      clearTemplateItemsForObject,
      saveWeeklyReport,
      updateWeeklyReport,
      saveMeetingMinutes,
      updateMeetingMinutes,
      addMeetingAgendaItem,
      updateMeetingAgendaItem,
      removeMeetingAgendaItem,
      addAgendaFromSource,
      createActionFromAgendaItem,
      createMemoFromAgendaItem,
      addResponsibilityItem,
      updateResponsibilityItem,
      createResponsibilityFromSource,
      createActionFromResponsibility,
      createEntityFromResponsibility,
      createMemoFromResponsibility,
      addLaunchScenario,
      updateLaunchScenario,
      setActiveLaunchScenario,
      createMemoFromLaunchScenario,
      createActionFromLaunchScenario,
      addOutlet,
      addStaffPlanPosition,
      addBudgetScenario,
      updateBudgetScenario,
      addBudgetLine,
      updateBudgetLine,
      deleteBudgetLine,
      createBudgetLineFromEntity,
      createMemoFromBudgetLine: createBudgetMemo,
      createActionFromBudgetLine: createBudgetAction,
      updateBudgetAccount,
      createBudgetVersionFromCurrent,
      updateBudgetVersion,
      addBudgetAssumption,
      updateBudgetAssumption,
      updateManagementFeeSettings,
      updateWinterModeSettings,
      addLaunchNeed,
      updateLaunchNeed,
      importLaunchNeeds,
      createBudgetLineFromLaunchNeed,
      createLaunchItemFromLaunchNeed,
      createMemoFromLaunchNeed,
      createActionFromLaunchNeed,
      updatePropertySettings,
      completeProjectSetup,
      updateBrandSettings,
      exportState,
      importState,
      clearLocalState,
      clearDemoDataForRealMode,
      hardResetAllData,
      restoreDemoSeed,
      clearDemoData,
      enableRealMode,
      getEntitiesByType,
      getAuditFor
    };
  }, [state]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

function migrateState(parsed: Partial<StoreState>): StoreState {
  const propertySettings = { ...seedPropertySettings, ...parsed.propertySettings };
  const useDemoSeed = !propertySettings.realMode && !propertySettings.demoSeedDisabled;
  const entities = (useDemoSeed ? mergeById(seedEntities, parsed.entities) : (parsed.entities ?? [])).map((item) => syncEntityDerivedFields(withClientFields(item)));
  const memos = assignMissingMemoNumbers(
    (useDemoSeed ? mergeById(seedMemos, parsed.memos) : (parsed.memos ?? [])).map((memo) => ({
      ownerDecision: "",
      ...memo,
      ...withClientFields(memo),
      memoNumber: memo.memoNumber ?? "",
      recipient: memo.recipient ?? "Заказчик / собственник",
      sender: memo.sender ?? "UPRO GROUP",
      responseDueDate: memo.responseDueDate ?? memo.decisionDeadline
    }))
  );

  return {
    entities,
    memos,
    actions: (useDemoSeed ? mergeById(seedActions, parsed.actions) : (parsed.actions ?? [])).map(withClientFields),
    communications: parsed.communications ?? [],
    weeklyReports: (useDemoSeed ? mergeById(seedWeeklyReports, parsed.weeklyReports) : (parsed.weeklyReports ?? [])).map((report) => ({
      ...withClientFields(report),
      ...report,
      memoIds: report.memoIds ?? [],
      budgetLineIds: report.budgetLineIds ?? [],
      launchNeedIds: report.launchNeedIds ?? [],
      decisionIds: report.decisionIds ?? [],
      reportType: report.reportType ?? "Еженедельный отчёт руководителя открытия",
      versionLabel: report.versionLabel ?? "v1",
      generatedBy: report.generatedBy ?? "UPRO GROUP"
    })),
    weeklyReportMemos: useDemoSeed ? mergeById(seedWeeklyReportMemos, parsed.weeklyReportMemos) : (parsed.weeklyReportMemos ?? []),
    meetingMinutes: assignMissingMeetingMinutesNumbers(parsed.meetingMinutes ?? []),
    meetingMinuteMemos: parsed.meetingMinuteMemos ?? [],
    meetingMinuteActions: parsed.meetingMinuteActions ?? [],
    meetingAgendaItems: (parsed.meetingAgendaItems ?? []).map((item) => withClientFields({ ...item, includeInProtocol: item.includeInProtocol ?? true })),
    responsibilityItems: parsed.responsibilityItems ?? [],
    launchScenarios: (useDemoSeed ? mergeById(seedLaunchScenarios, parsed.launchScenarios) : (parsed.launchScenarios ?? [])).map(withClientFields),
    auditLog: parsed.auditLog ?? [],
    departments: useDemoSeed ? mergeDepartments(seedDepartments, parsed.departments) : (parsed.departments ?? []),
    staffing: useDemoSeed ? (parsed.staffing ?? seedStaffing) : (parsed.staffing ?? []),
    outlets: useDemoSeed ? mergeById(seedOutlets, parsed.outlets) : (parsed.outlets ?? []),
    staffPlanPositions: useDemoSeed ? mergeById(seedStaffPlanPositions, parsed.staffPlanPositions) : (parsed.staffPlanPositions ?? []),
    budgetScenarios: useDemoSeed ? mergeById(seedBudgetScenarios, parsed.budgetScenarios) : (parsed.budgetScenarios ?? []),
    budgetLines: enrichBudgetLinesWithAccounts(useDemoSeed ? mergeById(seedBudgetLines, parsed.budgetLines) : (parsed.budgetLines ?? []), seedBudgetAccounts).map((line) => ({
      ...line,
      ...withClientFields(line),
      budgetVersionId: line.budgetVersionId ?? (useDemoSeed ? "budget-version-current" : undefined)
    })),
    budgetLineMemos: parsed.budgetLineMemos ?? [],
    budgetLineActions: parsed.budgetLineActions ?? [],
    budgetAccounts: mergeById(seedBudgetAccounts, parsed.budgetAccounts),
    budgetVersions: useDemoSeed ? mergeById(seedBudgetVersions, parsed.budgetVersions) : (parsed.budgetVersions ?? []),
    budgetAssumptions: useDemoSeed ? mergeById(seedBudgetAssumptions, parsed.budgetAssumptions) : (parsed.budgetAssumptions ?? []),
    launchNeeds: (useDemoSeed ? mergeById(seedLaunchNeeds, parsed.launchNeeds) : (parsed.launchNeeds ?? [])).map((item) => normalizeLaunchNeed(withClientFields(item))),
    managementFeeSettings: { ...seedManagementFeeSettings, ...parsed.managementFeeSettings },
    winterModeSettings: { ...seedWinterModeSettings, ...parsed.winterModeSettings },
    propertySettings,
    brandSettings: { ...seedBrandSettings, ...parsed.brandSettings }
  };
}

function createDemoState(): StoreState {
  return {
    ...initialState,
    propertySettings: { ...seedPropertySettings, realMode: false, demoSeedDisabled: false },
    brandSettings: seedBrandSettings
  };
}

function createRealModeState(current: StoreState, options: { resetSettings?: boolean } = {}): StoreState {
  return {
    ...current,
    entities: [],
    memos: [],
    actions: [],
    communications: [],
    weeklyReports: [],
    weeklyReportMemos: [],
    meetingMinutes: [],
    meetingMinuteMemos: [],
    meetingMinuteActions: [],
    meetingAgendaItems: [],
    responsibilityItems: [],
    launchScenarios: [],
    auditLog: [],
    departments: [],
    staffing: [],
    outlets: [],
    staffPlanPositions: [],
    budgetScenarios: [],
    budgetLines: [],
    budgetLineMemos: [],
    budgetLineActions: [],
    budgetVersions: [],
    budgetAssumptions: [],
    launchNeeds: [],
    propertySettings: {
      ...(options.resetSettings ? seedPropertySettings : current.propertySettings),
      comment: options.resetSettings ? "" : current.propertySettings.comment,
      realMode: true,
      demoSeedDisabled: true
    },
    brandSettings: options.resetSettings ? seedBrandSettings : current.brandSettings,
    budgetAccounts: current.budgetAccounts.length ? current.budgetAccounts : seedBudgetAccounts,
    managementFeeSettings: current.managementFeeSettings ?? seedManagementFeeSettings,
    winterModeSettings: current.winterModeSettings ?? seedWinterModeSettings
  };
}

function mergeById<T extends { id: string }>(seedItems: T[], storedItems: T[] | undefined) {
  const stored = storedItems ?? [];
  const storedIds = new Set(stored.map((item) => item.id));
  return [...stored, ...seedItems.filter((item) => !storedIds.has(item.id))];
}

function buildNewEntity(input: NewEntityInput, timestamp: string): LaunchEntity {
  const memoRequired = shouldRequireMemo(input);

  return syncEntityDerivedFields(withClientFields({
    id: `${input.type}-${crypto.randomUUID()}`,
    object: "Курортный отель, Судак",
    memoRequired,
    needsMemo: memoRequired,
    memoStatus: memoRequired ? "Нужна" : "Не требуется",
    ownerActionRequired: input.ownerRequest,
    todayStatus: "",
    todayUpdate: "",
    nextStep: "",
    lastUpdatedBy: "",
    lastStatusUpdateAt: "",
    ownerDecision: "",
    ownerDecisionDate: "",
    ownerDecisionComment: "",
    uproRecommendation: "",
    escalationRequired: false,
    escalationReason: "",
    comments: [],
    createdAt: timestamp,
    updatedAt: timestamp,
    ...input
  }));
}

function buildMeetingAgendaItem(input: NewMeetingAgendaItemInput, timestamp: string): MeetingAgendaItem {
  return withClientFields({
    ...input,
    includeInProtocol: input.includeInProtocol ?? true,
    id: `agenda-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    linkedActionItemId: null,
    linkedMemoId: null,
    createdAt: timestamp,
    updatedAt: timestamp
  });
}

function agendaInputFromSource(sourceType: string, sourceId: string, state: StoreState): NewMeetingAgendaItemInput | null {
  const allBudgetLines = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets);
  if (sourceType === "launch_item") {
    const item = state.entities.find((entity) => entity.id === sourceId);
    if (!item) return null;
    return {
      meetingId: null,
      sourceType,
      sourceId,
      title: item.title,
      description: item.description,
      discussionStatus: "Не обсуждалось",
      decisionText: item.ownerDecision || "",
      responsible: item.owner,
      dueDate: item.dueDate,
      createActionRequired: item.status === "Ожидает собственника" || item.riskLevel === "Критический",
      createMemoRequired: item.needsMemo || item.memoRequired === true,
      forwardToClient: item.status === "Ожидает собственника",
      includeInProtocol: true
    };
  }
  if (sourceType === "budget_line") {
    const line = allBudgetLines.find((item) => item.id === sourceId);
    if (!line) return null;
    return {
      meetingId: null,
      sourceType,
      sourceId,
      title: `Бюджетная строка: ${line.itemName}`,
      description: line.comment || `Сумма к согласованию: ${line.amountWithTax}`,
      discussionStatus: "Не обсуждалось",
      decisionText: "",
      responsible: line.paymentOwner || "Заказчик / собственник",
      dueDate: line.periodMonth,
      createActionRequired: line.status === "На согласовании",
      createMemoRequired: line.ownerDecisionRequired,
      forwardToClient: line.ownerDecisionRequired || line.paymentOwner === "Собственник" || line.paymentOwner === "Не определено",
      includeInProtocol: true
    };
  }
  if (sourceType === "launch_need") {
    const need = state.launchNeeds.find((item) => item.id === sourceId);
    if (!need) return null;
    return {
      meetingId: null,
      sourceType,
      sourceId,
      title: `Потребность запуска: ${need.needItem}`,
      description: need.comment || `Остаток потребности: ${need.remainingNeedAmount || need.totalAmount}`,
      discussionStatus: "Не обсуждалось",
      decisionText: "",
      responsible: need.responsible || need.paymentOwner || "UPRO GROUP",
      dueDate: need.deliveryDeadline || need.periodMonth || new Date().toISOString().slice(0, 10),
      createActionRequired: need.ownerDecisionRequired || need.criticalForOpening,
      createMemoRequired: need.ownerDecisionRequired || need.criticalForOpening,
      forwardToClient: need.ownerDecisionRequired || need.paymentOwner === "Собственник" || need.paymentOwner === "Не определено",
      includeInProtocol: true
    };
  }
  if (sourceType === "action_item") {
    const action = state.actions.find((item) => item.id === sourceId);
    if (!action) return null;
    return {
      meetingId: null,
      sourceType,
      sourceId,
      title: `Поручение: ${action.title}`,
      description: action.description,
      discussionStatus: "Не обсуждалось",
      decisionText: "",
      responsible: action.responsible,
      dueDate: action.dueDate,
      createActionRequired: false,
      createMemoRequired: action.priority === "Критический",
      forwardToClient: action.status === "Ожидает собственника" || /собственник|заказчик/i.test(action.responsible),
      includeInProtocol: true
    };
  }
  return null;
}

function buildActionFromAgendaItem(item: MeetingAgendaItem, timestamp: string): ActionItem {
  return {
    id: `action-agenda-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    sourceType: "meeting_agenda",
    sourceId: item.id,
    title: `По итогам совещания: ${item.title}`,
    description: item.decisionText || item.description,
    responsible: item.responsible || "UPRO GROUP",
    coResponsible: "Руководитель открытия",
    dueDate: item.dueDate || addDays(timestamp, 3),
    status: item.forwardToClient ? "Ожидает собственника" : "Новое",
    priority: item.createActionRequired ? "Высокий" : "Средний",
    openingDateImpact: "Поручение создано по итогам совещания и влияет на закрытие вопросов запуска.",
    comment: `Источник: пункт повестки ${item.title}.`,
    createdAt: timestamp,
    updatedAt: timestamp,
    closedAt: null
  };
}

function buildMemoFromAgendaItem(item: MeetingAgendaItem, memoNumber: string, timestamp: string): Memo {
  return {
    id: `memo-agenda-${crypto.randomUUID()}`,
    memoNumber,
    sourceId: item.id,
    sourceType: "meeting_agenda",
    object: "Курортный отель, Судак",
    recipient: "Заказчик / собственник",
    sender: "UPRO GROUP",
    type: "О необходимости решения собственника",
    title: `По вопросу повестки: ${item.title}`,
    status: "Черновик",
    essence: `UPRO GROUP фиксирует вопрос повестки совещания: ${item.title}.`,
    currentState: item.description,
    openingDateImpact: "Вопрос требует закрытия для сохранения управляемого графика запуска.",
    financialImpact: "Финансовое влияние требует подтверждения по итогам решения.",
    operationalRisks: "При отсутствии решения сохраняется риск задержки исполнения поручений штаба запуска.",
    uproPosition: "UPRO GROUP считает необходимым зафиксировать решение и ответственного.",
    uproProposal: item.decisionText || "Предлагаем согласовать решение на ближайшем штабе запуска.",
    ownerRequest: item.forwardToClient ? "Просим подтвердить позицию заказчика / собственника." : "Просим принять решение по вопросу повестки.",
    ownerDecision: "",
    decisionDeadline: item.dueDate || addDays(timestamp, 3),
    responseDueDate: item.dueDate || addDays(timestamp, 3),
    attachments: "Повестка совещания, протокол совещания.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function buildResponsibilityItem(input: NewResponsibilityItemInput, timestamp: string): ResponsibilityItem {
  return {
    ...input,
    id: `responsibility-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    linkedActionItemId: null,
    linkedLaunchItemId: null,
    linkedMemoId: null,
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function responsibilityInputFromSource(sourceType: string, sourceId: string, state: StoreState): NewResponsibilityItemInput | null {
  const allBudgetLines = getAllBudgetLines(state.budgetLines, state.staffPlanPositions, state.outlets);
  if (sourceType === "launch_item") {
    const item = state.entities.find((entity) => entity.id === sourceId);
    if (!item) return null;
    return {
      sourceType,
      sourceId,
      direction: item.departmentName || item.section,
      question: item.title,
      customerRole: item.ownerActionRequired || item.ownerRequest ? "согласует" : "информируется",
      managementCompanyRole: "отвечает",
      contractorRole: item.status === "Ожидает подрядчика" ? "исполняет" : "не участвует",
      departmentHeadRole: "исполняет",
      responsible: item.owner,
      approver: item.coOwner || "Руководитель открытия",
      informed: "Заказчик / собственник",
      status: item.status,
      comment: item.ownerActionRequired || item.uproPosition || item.description
    };
  }
  if (sourceType === "budget_line") {
    const line = allBudgetLines.find((item) => item.id === sourceId);
    if (!line) return null;
    return {
      sourceType,
      sourceId,
      direction: line.departmentName || line.category,
      question: line.itemName,
      customerRole: line.paymentOwner === "Собственник" || line.paymentOwner === "Не определено" ? "согласует" : "информируется",
      managementCompanyRole: "отвечает",
      contractorRole: "не участвует",
      departmentHeadRole: "информируется",
      responsible: line.paymentOwner || "Не определено",
      approver: "Заказчик / собственник",
      informed: "UPRO GROUP",
      status: line.status,
      comment: line.comment || ""
    };
  }
  if (sourceType === "launch_need") {
    const need = state.launchNeeds.find((item) => item.id === sourceId);
    if (!need) return null;
    return {
      sourceType,
      sourceId,
      direction: need.departmentName || "Потребность запуска",
      question: need.needItem,
      customerRole: need.paymentOwner === "Собственник" || need.paymentOwner === "Не определено" ? "согласует" : "информируется",
      managementCompanyRole: "отвечает",
      contractorRole: "исполняет",
      departmentHeadRole: "информируется",
      responsible: need.responsible || "UPRO GROUP",
      approver: need.approver || "Заказчик / собственник",
      informed: "Руководитель открытия",
      status: need.status,
      comment: need.comment || ""
    };
  }
  if (sourceType === "action_item") {
    const action = state.actions.find((item) => item.id === sourceId);
    if (!action) return null;
    return {
      sourceType,
      sourceId,
      direction: action.sourceType || "Поручения",
      question: action.title,
      customerRole: /заказчик|собственник/i.test(action.responsible) ? "отвечает" : "информируется",
      managementCompanyRole: "отвечает",
      contractorRole: "не участвует",
      departmentHeadRole: "исполняет",
      responsible: action.responsible,
      approver: action.coResponsible,
      informed: "Руководитель открытия",
      status: action.status,
      comment: action.comment || action.description
    };
  }
  return null;
}

function buildActionFromResponsibility(item: ResponsibilityItem, timestamp: string): ActionItem {
  return {
    id: `action-responsibility-${crypto.randomUUID()}`,
    propertyId: "demo-sudak",
    sourceType: "responsibility_item",
    sourceId: item.id,
    title: `Закрепить ответственность: ${item.question}`,
    description: item.comment || "Необходимо подтвердить роли сторон и ответственного.",
    responsible: item.responsible || "UPRO GROUP",
    coResponsible: item.approver || "",
    dueDate: addDays(timestamp, 3),
    status: "Новое",
    priority: item.status === "Критический" ? "Критический" : "Средний",
    openingDateImpact: "Незакреплённая ответственность может задержать закрытие вопроса запуска.",
    comment: `Матрица ответственности: ${item.direction}.`,
    createdAt: timestamp,
    updatedAt: timestamp,
    closedAt: null
  };
}

function buildMemoFromResponsibility(item: ResponsibilityItem, memoNumber: string, timestamp: string): Memo {
  return {
    id: `memo-responsibility-${crypto.randomUUID()}`,
    memoNumber,
    sourceId: item.id,
    sourceType: "responsibility_item",
    object: "Курортный отель, Судак",
    recipient: "Заказчик / собственник",
    sender: "UPRO GROUP",
    type: "О зоне ответственности",
    title: `О зоне ответственности: ${item.question}`,
    status: "Черновик",
    essence: `UPRO GROUP фиксирует необходимость закрепить зоны ответственности по вопросу: ${item.question}.`,
    currentState: item.comment || `Текущий статус: ${item.status}.`,
    openingDateImpact: "Неопределённость ответственности может повлиять на темп подготовки объекта к открытию.",
    financialImpact: "Финансовое влияние требует уточнения при задержке исполнения.",
    operationalRisks: "Риск несогласованного исполнения между заказчиком, УК, подрядчиком и руководителем службы.",
    uproPosition: "UPRO GROUP считает необходимым закрепить ответственного и согласующего по вопросу.",
    uproProposal: `Предлагаем назначить ответственным: ${item.responsible || "не указано"}, согласующим: ${item.approver || "не указано"}.`,
    ownerRequest: "Просим подтвердить роль заказчика / собственника в матрице ответственности.",
    ownerDecision: "",
    decisionDeadline: addDays(timestamp, 3),
    responseDueDate: addDays(timestamp, 3),
    attachments: "Матрица ответственности, карточка вопроса запуска.",
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

function addDays(date: string, days: number) {
  const value = new Date(date);
  value.setDate(value.getDate() + days);
  return value.toISOString().slice(0, 10);
}

function mergeDepartments(seedItems: DepartmentReadiness[], storedItems: DepartmentReadiness[] | undefined) {
  const seedById = new Map(seedItems.map((item) => [item.id, item]));

  return mergeById(seedItems, storedItems).map((item) => ({
    ...seedById.get(item.id),
    ...item
  }));
}

function getNextWeeklyReportNumber(year: number, reports: Pick<WeeklyReport, "reportNumber">[]) {
  const max = reports
    .map((report) => report.reportNumber)
    .filter((reportNumber) => reportNumber.startsWith(`ЕО-${year}-`))
    .map((reportNumber) => Number(reportNumber.split("-").at(-1)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);

  return `ЕО-${year}-${String(max + 1).padStart(3, "0")}`;
}

function assignMissingMeetingMinutesNumbers(minutesItems: MeetingMinutes[]) {
  const used: MeetingMinutes[] = [];
  return minutesItems.map((minutes) => {
    if (minutes.minuteNumber) {
      used.push(minutes);
      return {
        sentAt: null,
        closedAt: null,
        approvedBy: "",
        ownerDecisions: minutes.decisions,
        uproPosition: "",
        ...minutes
      };
    }

    const minuteNumber = getNextMeetingMinutesNumber(new Date(minutes.createdAt).getFullYear(), used);
    const updated = {
      sentAt: null,
      closedAt: null,
      approvedBy: "",
      ownerDecisions: minutes.decisions,
      uproPosition: "",
      ...minutes,
      minuteNumber
    };
    used.push(updated);
    return updated;
  });
}

function getNextMeetingMinutesNumber(year: number, minutesItems: Pick<MeetingMinutes, "minuteNumber">[]) {
  const max = minutesItems
    .map((minutes) => minutes.minuteNumber)
    .filter((minuteNumber) => minuteNumber?.startsWith(`ПР-${year}-`))
    .map((minuteNumber) => Number(minuteNumber.split("-").at(-1)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);

  return `ПР-${year}-${String(max + 1).padStart(3, "0")}`;
}

function assignMissingMemoNumbers(memos: Memo[]) {
  const used: Memo[] = [];
  return memos.map((memo) => {
    if (memo.memoNumber) {
      used.push(memo);
      return memo;
    }

    const memoNumber = getNextMemoNumber(new Date(memo.createdAt).getFullYear(), used);
    const updated = { ...memo, memoNumber };
    used.push(updated);
    return updated;
  });
}

function getNextMemoNumber(year: number, memos: Pick<Memo, "memoNumber">[]) {
  const max = memos
    .map((memo) => memo.memoNumber)
    .filter((memoNumber) => memoNumber.startsWith(`СЗ-${year}-`))
    .map((memoNumber) => Number(memoNumber.split("-").at(-1)))
    .filter((value) => Number.isFinite(value))
    .reduce((highest, value) => Math.max(highest, value), 0);

  return `СЗ-${year}-${String(max + 1).padStart(3, "0")}`;
}

function currentYear() {
  return new Date().getFullYear();
}

function getClosedAt(currentClosedAt: string | null | undefined, status: ActionItem["status"] | undefined) {
  if (!status) {
    return currentClosedAt ?? null;
  }

  return status === "Закрыто" ? new Date().toISOString() : null;
}

export function useStore() {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error("useStore must be used within StoreProvider");
  }

  return context;
}
