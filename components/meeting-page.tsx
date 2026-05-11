"use client";

import Link from "next/link";
import { ClipboardList, FileText, ListPlus, Plus, SendToBack, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { MeetingSectionTabs } from "@/components/section-tabs";
import { RiskBadge, StatusBadge } from "@/components/status-badge";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import {
  MEETING_OBJECT_NAME,
  MEETING_TARGET_OPENING_DATE,
  buildMeetingMinutesInput,
  getCriticalQuestionCountForDepartment,
  getMeetingData,
  getWeakZoneLabels
} from "@/lib/meeting";
import { entityTypeToRoute } from "@/lib/routes";
import { useStore } from "@/lib/store";
import { formatDate, percent } from "@/lib/utils";
import type { ActionItem, BudgetLine, LaunchEntity, LaunchNeed, MeetingAgendaItem, NewActionItemInput, NewEntityInput, NewMeetingAgendaItemInput } from "@/lib/types";

type MeetingDecisionItem = {
  id: string;
  sourceType: "launch_item" | "launch_need" | "budget_line" | "action_item";
  title: string;
  riskLabel: string;
  dueDate?: string | null;
  request: string;
  financialImpact: string;
  href: string;
};

export function MeetingPage() {
  const {
    entities,
    departments,
    memos,
    actions,
    budgetLines,
    launchNeeds,
    meetingAgendaItems,
    launchScenarios,
    addEntity,
    addAction,
    saveMeetingMinutes,
    addMeetingAgendaItem,
    updateMeetingAgendaItem,
    removeMeetingAgendaItem,
    addAgendaFromSource,
    createActionFromAgendaItem,
    createMemoFromAgendaItem,
    forwardToClient
  } = useStore();
  const [createdId, setCreatedId] = useState("");
  const [quickActionMessage, setQuickActionMessage] = useState("");
  const data = useMemo(() => getMeetingData({ entities, departments, memos, actions }), [actions, departments, entities, memos]);
  const activeScenario = launchScenarios.find((item) => item.isActive);
  const decisionItems = useMemo(
    () => buildMeetingDecisionItems(entities, launchNeeds, budgetLines, actions),
    [actions, budgetLines, entities, launchNeeds]
  );

  const createMinutes = () => {
    const base = buildMeetingMinutesInput(data);
    const protocolAgenda = meetingAgendaItems.filter((item) => item.includeInProtocol !== false);
    const discussedAgenda = protocolAgenda.filter((item) => item.discussionStatus !== "Не обсуждалось");
    const clientAgenda = protocolAgenda.filter((item) => item.forwardToClient || item.forwardedToClient);
    const agendaText = protocolAgenda.length
      ? protocolAgenda.map((item) => `- ${item.title}. Статус: ${item.discussionStatus}. Решение: ${item.decisionText || "не зафиксировано"}. Ответственный: ${item.responsible || "не указан"}. Срок: ${item.dueDate ? formatDate(item.dueDate) : "не указан"}.`).join("\n")
      : "- Повестка вручную не заполнена.";
    const minutes = saveMeetingMinutes({
      ...base,
      summary: [
        base.summary,
        activeScenario ? `Активный сценарий запуска: ${activeScenario.name}. ${activeScenario.description}` : "Активный сценарий запуска не выбран."
      ].join("\n"),
      decisions: [base.decisions, "", "Обсуждённые вопросы повестки:", agendaText].join("\n"),
      ownerDecisions: [
        base.ownerDecisions,
        "",
        "Вопросы заказчику / собственнику из повестки:",
        clientAgenda.length ? clientAgenda.map((item) => `- ${item.title}. Требуется: ${item.decisionText || item.description}`).join("\n") : "- Нет дополнительных вопросов заказчику / собственнику."
      ].join("\n"),
      actionItems: [
        base.actionItems,
        "",
        "Поручения по повестке:",
        discussedAgenda.length ? discussedAgenda.map((item) => `- ${item.title}. Ответственный: ${item.responsible || "не указан"}. Срок: ${item.dueDate ? formatDate(item.dueDate) : "не указан"}.`).join("\n") : "- Нет дополнительных поручений по повестке."
      ].join("\n"),
      risks: [base.risks, "", "Повестка совещания:", agendaText].join("\n"),
      nextSteps: [
        base.nextSteps,
        protocolAgenda.some((item) => item.createActionRequired) ? "Создать и проконтролировать поручения по пунктам повестки." : "",
        protocolAgenda.some((item) => item.createMemoRequired) ? "Подготовить служебные записки по пунктам повестки." : "",
        clientAgenda.length ? "Передать заказчику / собственнику вопросы из повестки, требующие решения." : ""
      ].filter(Boolean).join("\n"),
      memoIds: [...(base.memoIds ?? []), ...protocolAgenda.map((item) => item.linkedMemoId).filter(Boolean) as string[]],
      actionItemIds: [...(base.actionItemIds ?? []), ...protocolAgenda.map((item) => item.linkedActionItemId).filter(Boolean) as string[]]
    });
    setCreatedId(minutes.id);
  };

  return (
    <>
      <PageHeader
        title="Совещание по запуску"
        description="Единый управленческий экран для встречи с собственником, заказчиком и управляющей компанией."
        actions={
          <Button onClick={createMinutes}>
            <ClipboardList aria-hidden="true" />
            Сформировать протокол совещания
          </Button>
        }
      />
      <MeetingSectionTabs />
      <MeetingHowTo />
      {quickActionMessage ? (
        <div className="mb-4 rounded-md border border-accent/40 bg-accent-soft p-3 text-sm font-medium">
          {quickActionMessage}
        </div>
      ) : null}
      <AgendaBlock
        agendaItems={meetingAgendaItems}
        criticalBlockers={data.criticalBlockers}
        ownerDecisions={data.ownerDecisions}
        budgetLines={budgetLines}
        launchNeeds={launchNeeds}
        actions={actions}
        onAdd={addMeetingAgendaItem}
        onAddSource={addAgendaFromSource}
        onUpdate={updateMeetingAgendaItem}
        onRemove={removeMeetingAgendaItem}
        onAction={createActionFromAgendaItem}
        onMemo={createMemoFromAgendaItem}
        onForward={(item) => {
          forwardToClient("meeting_agenda", item.id);
          updateMeetingAgendaItem(item.id, { forwardToClient: true, discussionStatus: "Передано заказчику" });
          if (item.sourceType && item.sourceId && ["launch_item", "launch_need", "budget_line", "action_item"].includes(item.sourceType)) {
            forwardToClient(item.sourceType as "launch_item" | "launch_need" | "budget_line" | "action_item", item.sourceId);
          }
        }}
      />

      {createdId ? (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-success">
          Протокол создан.{" "}
          <Link href={`/meeting-minutes/${createdId}`} className="underline">
            Открыть документ
          </Link>
        </div>
      ) : null}

      <Card className="mb-6 overflow-hidden">
        <div className="bg-foreground p-5 text-white">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_repeat(4,auto)] lg:items-end">
            <div>
              <p className="text-sm text-white/65">Объект</p>
              <h2 className="mt-1 text-2xl font-semibold">{MEETING_OBJECT_NAME}</h2>
            </div>
            <HeaderMetric label="Плановая дата открытия" value={formatDate(MEETING_TARGET_OPENING_DATE)} />
            <HeaderMetric label="Текущий статус" value={data.currentStatus} />
            <HeaderMetric label="Готовность" value={percent(data.launchReadiness)} />
            <HeaderMetric label="Сценарий" value={activeScenario?.name || "не выбран"} />
            <div>
              <p className="text-sm text-white/65">Общий вывод</p>
              <Badge tone={conclusionTone(data.overallConclusion)} className="mt-1">{data.overallConclusion}</Badge>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6">
        <CriticalBlockers
          items={data.criticalBlockers}
          onCreate={() => {
            const entity = addEntity(createCriticalBlockerInput());
            addMeetingAgendaItem(agendaFromEntity(entity));
            setQuickActionMessage("Критический блокер создан и добавлен в повестку совещания.");
          }}
        />
        <CriticalDepartments
          departments={data.criticalDepartments}
          entities={entities}
        />
        <OwnerDecisions
          items={decisionItems}
          onCreate={() => {
            const entity = addEntity(createDecisionInput());
            addMeetingAgendaItem(agendaFromEntity(entity));
            setQuickActionMessage("Решение заказчика создано и добавлено в повестку совещания.");
          }}
        />
        <UproPosition
          items={data.uproPositionItems}
          onCreate={() => {
            const entity = addEntity(createUproPositionInput());
            addMeetingAgendaItem(agendaFromEntity(entity));
            setQuickActionMessage("Позиция UPRO GROUP создана и добавлена в повестку совещания.");
          }}
        />
        <OpenMemos items={data.openMemos} />
        <CriticalActions
          items={data.criticalActions}
          onCreate={() => {
            const action = addAction(createCriticalActionInput());
            addMeetingAgendaItem(agendaFromAction(action));
            setQuickActionMessage("Поручение создано и добавлено в повестку совещания.");
          }}
        />
        <MinutesDraftPreview onCreate={createMinutes} />
      </div>
    </>
  );
}

function AgendaBlock({
  agendaItems,
  criticalBlockers,
  ownerDecisions,
  budgetLines,
  launchNeeds,
  actions,
  onAdd,
  onAddSource,
  onUpdate,
  onRemove,
  onAction,
  onMemo,
  onForward
}: {
  agendaItems: MeetingAgendaItem[];
  criticalBlockers: ReturnType<typeof getMeetingData>["criticalBlockers"];
  ownerDecisions: ReturnType<typeof getMeetingData>["ownerDecisions"];
  budgetLines: ReturnType<typeof useStore>["budgetLines"];
  launchNeeds: ReturnType<typeof useStore>["launchNeeds"];
  actions: ReturnType<typeof useStore>["actions"];
  onAdd: (input: NewMeetingAgendaItemInput) => MeetingAgendaItem;
  onAddSource: (sourceType: string, sourceId: string) => MeetingAgendaItem | null;
  onUpdate: (id: string, patch: Partial<MeetingAgendaItem>) => void;
  onRemove: (id: string) => void;
  onAction: (id: string) => unknown;
  onMemo: (id: string) => unknown;
  onForward: (item: MeetingAgendaItem) => void;
}) {
  const [draft, setDraft] = useState<NewMeetingAgendaItemInput>({
    meetingId: null,
    sourceType: null,
    sourceId: null,
    title: "",
    description: "",
    discussionStatus: "Не обсуждалось",
    decisionText: "",
    responsible: "UPRO GROUP",
    dueDate: new Date().toISOString().slice(0, 10),
    createActionRequired: false,
    createMemoRequired: false,
    forwardToClient: false,
    includeInProtocol: true
  });
  const [message, setMessage] = useState("");
  const addManual = () => {
    if (!draft.title.trim()) {
      setMessage("Укажите вопрос повестки.");
      return;
    }
    onAdd(draft);
    setDraft({ ...draft, title: "", description: "", decisionText: "" });
    setMessage("Пункт повестки добавлен.");
  };
  const sourceButtons = [
    ...criticalBlockers.slice(0, 4).map((item) => ({ label: `Блокер: ${item.title}`, type: "launch_item", id: item.id })),
    ...ownerDecisions.slice(0, 4).map((item) => ({ label: `Решение: ${item.title}`, type: "launch_item", id: item.id })),
    ...budgetLines.filter((item) => item.status === "На согласовании" || item.ownerDecisionRequired).slice(0, 4).map((item) => ({ label: `Бюджет: ${item.itemName}`, type: "budget_line", id: item.id })),
    ...launchNeeds.filter((item) => item.ownerDecisionRequired || item.criticalForOpening).slice(0, 4).map((item) => ({ label: `Потребность: ${item.needItem}`, type: "launch_need", id: item.id })),
    ...actions.filter((item) => item.priority === "Критический" || item.status === "Ожидает собственника").slice(0, 4).map((item) => ({ label: `Поручение: ${item.title}`, type: "action_item", id: item.id }))
  ];

  return (
    <Card className="mb-6 p-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h3 className="text-xl font-semibold">Повестка совещания</h3>
          <p className="mt-1 text-sm text-muted">Рабочие вопросы совещания: решения, поручения, записки и передача заказчику / собственнику.</p>
        </div>
        <Badge tone="warning">пунктов: {agendaItems.length}</Badge>
      </div>
      {message ? <div className="mt-3 rounded-md border border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</div> : null}
      <div className="mt-4 grid gap-3 lg:grid-cols-4">
        <Field label="Вопрос"><input className={inputClass} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></Field>
        <Field label="Ответственный"><input className={inputClass} value={draft.responsible} onChange={(event) => setDraft({ ...draft, responsible: event.target.value })} /></Field>
        <Field label="Срок"><input className={inputClass} type="date" value={draft.dueDate ?? ""} onChange={(event) => setDraft({ ...draft, dueDate: event.target.value })} /></Field>
        <div className="flex items-end"><Button onClick={addManual}><Plus aria-hidden="true" />Добавить вручную</Button></div>
        <div className="lg:col-span-4"><Field label="Описание"><textarea className={textareaClass} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {sourceButtons.map((item) => (
          <Button key={`${item.type}-${item.id}`} variant="secondary" onClick={() => onAddSource(item.type, item.id)}>
            <ListPlus aria-hidden="true" />
            {item.label}
          </Button>
        ))}
      </div>
      <div className="mt-5 grid gap-3">
        {agendaItems.length ? agendaItems.map((item) => (
          <div key={item.id} className="rounded-md border border-border p-4">
            <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={item.discussionStatus === "Решение принято" ? "success" : item.discussionStatus === "Передано заказчику" ? "warning" : "neutral"}>{item.discussionStatus}</Badge>
                  {item.sourceType ? <Badge>{item.sourceType}</Badge> : null}
                </div>
                <h4 className="mt-2 font-semibold">{item.title}</h4>
                <p className="mt-1 text-sm leading-6 text-muted">{item.description || "Описание не указано."}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" onClick={() => setMessage("Отредактируйте поля пункта повестки и нажмите “Сохранить”.")}>Редактировать</Button>
                <Button variant="secondary" onClick={() => setMessage(`Пункт “${item.title}” сохранён.`)}>Сохранить</Button>
                <Button variant="secondary" onClick={() => onUpdate(item.id, { discussionStatus: "Решение принято", decisionText: item.decisionText || "Решение зафиксировано на совещании.", includeInProtocol: true })}>Зафиксировать решение</Button>
                <Button variant="secondary" onClick={() => { onAction(item.id); setMessage("Поручение создано и доступно в action_items."); }}>Поручение</Button>
                <Button variant="secondary" onClick={() => { onMemo(item.id); setMessage("Служебная записка создана и доступна в разделе записок."); }}><FileText aria-hidden="true" />Записка</Button>
                <Button variant="secondary" onClick={() => { onForward(item); setMessage("Пункт передан заказчику и появится в окне заказчика."); }}><SendToBack aria-hidden="true" />Передать заказчику</Button>
                <Button variant="danger" onClick={() => onRemove(item.id)}><Trash2 aria-hidden="true" />Исключить</Button>
              </div>
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-2">
              <Field label="Название"><input className={inputClass} value={item.title} onChange={(event) => onUpdate(item.id, { title: event.target.value })} /></Field>
              <Field label="Ответственный"><input className={inputClass} value={item.responsible} onChange={(event) => onUpdate(item.id, { responsible: event.target.value })} /></Field>
              <Field label="Описание"><textarea className={textareaClass} value={item.description} onChange={(event) => onUpdate(item.id, { description: event.target.value })} /></Field>
              <Field label="Решение"><textarea className={textareaClass} value={item.decisionText} onChange={(event) => onUpdate(item.id, { decisionText: event.target.value })} /></Field>
            </div>
            <div className="mt-3 grid gap-3 lg:grid-cols-4">
              <Field label="Статус обсуждения">
                <select className={inputClass} value={item.discussionStatus} onChange={(event) => onUpdate(item.id, { discussionStatus: event.target.value })}>
                  {["Не обсуждалось", "Обсуждено", "Решение принято", "Требует доработки", "Передано заказчику", "Закрыто"].map((status) => <option key={status}>{status}</option>)}
                </select>
              </Field>
              <Field label="Срок"><input className={inputClass} type="date" value={item.dueDate ?? ""} onChange={(event) => onUpdate(item.id, { dueDate: event.target.value })} /></Field>
              <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={item.createActionRequired} onChange={(event) => onUpdate(item.id, { createActionRequired: event.target.checked })} />Требуется поручение</label>
              <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={item.createMemoRequired} onChange={(event) => onUpdate(item.id, { createMemoRequired: event.target.checked })} />Требуется записка</label>
              <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={item.forwardToClient} onChange={(event) => onUpdate(item.id, { forwardToClient: event.target.checked })} />Передать заказчику</label>
              <label className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-sm"><input type="checkbox" checked={item.includeInProtocol !== false} onChange={(event) => onUpdate(item.id, { includeInProtocol: event.target.checked })} />Включить в протокол</label>
            </div>
            <div className="mt-3">
              <RelatedRecordsPanel sourceType="meeting_agenda" sourceId={item.id} compact />
            </div>
          </div>
        )) : <p className="rounded-md border border-dashed border-border p-4 text-sm text-muted">Повестка пока пуста. Добавьте вопрос вручную или выберите один из критических вопросов ниже.</p>}
      </div>
    </Card>
  );
}

function HeaderMetric({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-sm text-white/65">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
    </div>
  );
}

function MeetingHowTo() {
  return (
    <Card className="mb-6 p-4">
      <h3 className="text-lg font-semibold">Как заполнить совещание</h3>
      <ol className="mt-3 grid gap-2 text-sm leading-6 text-muted md:grid-cols-2 xl:grid-cols-3">
        <li>1. Добавьте пункт повестки вручную.</li>
        <li>2. Добавьте критические вопросы из потребности, бюджета или служб.</li>
        <li>3. Зафиксируйте решение.</li>
        <li>4. Создайте поручение.</li>
        <li>5. Передайте заказчику при необходимости.</li>
        <li>6. Сформируйте протокол.</li>
      </ol>
    </Card>
  );
}

function CriticalBlockers({ items, onCreate }: { items: ReturnType<typeof getMeetingData>["criticalBlockers"]; onCreate: () => void }) {
  return (
    <MeetingSection title="Критические блокеры" count={items.length} tone="danger">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Критических блокеров нет"
            description="Добавьте вопрос, если он блокирует дату открытия, продажи, документы, персонал, номерной фонд, подрядчиков, пляж или IT."
            actions={
              <>
                <Button variant="secondary" onClick={onCreate}>Добавить критический блокер</Button>
                <Link href="/blockers" className={secondaryLinkClass}>Открыть все вопросы</Link>
              </>
            }
          />
        }
        headers={["Название", "Раздел", "Статус", "Срок", "Ответственный", "Что требуется от заказчика / собственника", "Открыть"]}
        rows={items.map((item) => [
          item.title,
          item.section,
          <StatusBadge key="status" status={item.status} />,
          formatDate(item.dueDate),
          item.owner,
          item.ownerActionRequired || item.ownerRequest || "Не указано",
          <Link key="open" href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="font-medium text-primary">Открыть</Link>
        ])}
      />
    </MeetingSection>
  );
}

function CriticalDepartments({
  departments,
  entities
}: {
  departments: ReturnType<typeof getMeetingData>["criticalDepartments"];
  entities: ReturnType<typeof useStore>["entities"];
}) {
  return (
    <MeetingSection title="Критическая неготовность служб" count={departments.length} tone="danger">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Критической неготовности служб нет"
            description="Если служба не готова к запуску, создайте вопрос запуска по службе."
            actions={
              <>
                <Link href="/departments" className={secondaryLinkClass}>Открыть готовность служб</Link>
                <Link href="/departments" className={secondaryLinkClass}>Создать вопрос по службе</Link>
              </>
            }
          />
        }
        headers={["Служба", "Итоговая готовность", "Слабые зоны", "Критические вопросы", "Открыть службу"]}
        rows={departments.map((item) => [
          item.name,
          percent(item.finalReadiness),
          getWeakZoneLabels(item).join(", ") || "Нет слабых зон ниже 70%",
          getCriticalQuestionCountForDepartment(entities, item.name),
          <Link key="open" href={`/departments?department=${encodeURIComponent(item.name)}`} className="font-medium text-primary">Открыть службу</Link>
        ])}
      />
    </MeetingSection>
  );
}

function OwnerDecisions({ items, onCreate }: { items: MeetingDecisionItem[]; onCreate: () => void }) {
  return (
    <MeetingSection title="Решения заказчика" count={items.length} tone="warning">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Нет вопросов на решение заказчика"
            description="Добавьте вопрос, если нужно решение, согласование, источник оплаты или подтверждение заказчика."
            actions={
              <>
                <Button variant="secondary" onClick={onCreate}>Добавить решение заказчика</Button>
                <Link href="/client-portal" className={secondaryLinkClass}>Открыть окно заказчика</Link>
              </>
            }
          />
        }
        headers={["Вопрос", "Риск", "Срок", "Что требуется", "Финансовое влияние", "Решение"]}
        rows={items.map((item) => [
          item.title,
          item.sourceType === "launch_item" ? <RiskBadge key="risk" level={item.riskLabel as LaunchEntity["riskLevel"]} /> : item.riskLabel,
          item.dueDate ? formatDate(item.dueDate) : "Не указан",
          item.request,
          item.financialImpact,
          <Link key="decision" href={item.href} className="font-medium text-primary">Зафиксировать решение</Link>
        ])}
      />
    </MeetingSection>
  );
}

function UproPosition({ items, onCreate }: { items: ReturnType<typeof getMeetingData>["uproPositionItems"]; onCreate: () => void }) {
  return (
    <MeetingSection title="Позиция UPRO GROUP" count={items.length} tone="danger">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Позиция UPRO GROUP не зафиксирована"
            description="Зафиксируйте позицию УК по критичным вопросам: влияние на срок, бюджет, риски и рекомендуемое решение."
            actions={
              <>
                <Button variant="secondary" onClick={onCreate}>Добавить позицию UPRO GROUP</Button>
                <Link href="/dashboard" className={secondaryLinkClass}>Открыть критические вопросы</Link>
              </>
            }
          />
        }
        headers={["Вопрос", "Позиция UPRO GROUP", "Рекомендация", "Записка"]}
        rows={items.map((item) => [
          item.title,
          item.uproPosition,
          item.uproRecommendation || "Рекомендация совпадает с позицией.",
          item.needsMemo || item.memoRequired ? "Нужна" : "Не требуется"
        ])}
      />
    </MeetingSection>
  );
}

function OpenMemos({ items }: { items: ReturnType<typeof getMeetingData>["openMemos"] }) {
  return (
    <MeetingSection title="Служебные записки" count={items.length} tone="warning">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Нет служебных записок к совещанию"
            description="Создайте записку по блокеру, бюджетному изменению, потребности или решению заказчика."
            actions={
              <>
                <Link href="/memos" className={secondaryLinkClass}>Создать служебную записку</Link>
                <Link href="/memos" className={secondaryLinkClass}>Открыть записки</Link>
              </>
            }
          />
        }
        headers={["Номер", "Тема", "Адресат", "Статус", "Срок ответа", "Открыть"]}
        rows={items.map((memo) => [
          memo.memoNumber,
          memo.title,
          memo.recipient,
          <Badge key="status" tone={memo.status === "Закрыта" ? "success" : "warning"}>{memo.status}</Badge>,
          formatDate(memo.responseDueDate),
          <Link key="open" href={`/memos/${memo.id}`} className="font-medium text-primary">Открыть</Link>
        ])}
      />
    </MeetingSection>
  );
}

function CriticalActions({ items, onCreate }: { items: ReturnType<typeof getMeetingData>["criticalActions"]; onCreate: () => void }) {
  return (
    <MeetingSection title="Поручения" count={items.length} tone="danger">
      <MeetingTable
        empty={
          <MeetingEmptyState
            title="Нет критических или просроченных поручений"
            description="Создайте поручение из решения совещания, бюджетной строки, потребности или вопроса запуска."
            actions={
              <>
                <Button variant="secondary" onClick={onCreate}>Создать поручение</Button>
                <Link href="/actions" className={secondaryLinkClass}>Открыть поручения</Link>
              </>
            }
          />
        }
        headers={["Поручение", "Ответственный", "Срок", "Статус", "Источник", "Открыть"]}
        rows={items.map((action) => [
          action.title,
          action.responsible,
          formatDate(action.dueDate),
          <Badge key="status" tone={action.status === "Просрочено" ? "danger" : "warning"}>{action.status}</Badge>,
          action.sourceType ? `${action.sourceType}${action.sourceId ? ` / ${action.sourceId}` : ""}` : "Создано вручную",
          <Link key="open" href={`/actions/${action.id}`} className="font-medium text-primary">Открыть</Link>
        ])}
      />
    </MeetingSection>
  );
}

function MinutesDraftPreview({ onCreate }: { onCreate: () => void }) {
  return (
    <Card className="p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h3 className="text-lg font-semibold">Протокол совещания</h3>
          <p className="mt-1 text-sm text-muted">
            Черновик автоматически соберёт критические блокеры, решения заказчика / собственника, критические службы, открытые служебные записки, критические поручения и следующие шаги.
          </p>
        </div>
        <Button onClick={onCreate}>
          <FileText aria-hidden="true" />
          Сформировать протокол совещания
        </Button>
      </div>
    </Card>
  );
}

function MeetingSection({
  title,
  count,
  tone,
  children
}: {
  title: string;
  count: number;
  tone: "neutral" | "warning" | "danger";
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-border p-4">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Badge tone={tone}>{count}</Badge>
      </div>
      {children}
    </Card>
  );
}

function MeetingTable({
  headers,
  rows,
  empty
}: {
  headers: string[];
  rows: React.ReactNode[][];
  empty: React.ReactNode;
}) {
  if (!rows.length) {
    return <div className="p-5">{empty}</div>;
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[980px] text-left text-sm">
        <thead className="bg-surface-muted text-xs uppercase text-muted">
          <tr>
            {headers.map((header) => (
              <th key={header} className="px-4 py-3">{header}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} className="border-t border-border align-top">
              {row.map((cell, cellIndex) => (
                <td key={cellIndex} className="max-w-[340px] px-4 py-3 leading-5">{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function MeetingEmptyState({ title, description, actions }: { title: string; description: string; actions: React.ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-border bg-white p-5 text-center">
      <h4 className="text-base font-semibold">{title}</h4>
      <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      <div className="mt-4 flex flex-wrap justify-center gap-2">{actions}</div>
    </div>
  );
}

const secondaryLinkClass = "inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted";

function buildMeetingDecisionItems(
  entities: LaunchEntity[],
  launchNeeds: LaunchNeed[],
  budgetLines: BudgetLine[],
  actions: ActionItem[]
): MeetingDecisionItem[] {
  const activeEntities = entities
    .filter((item) => item.status !== "Закрыто" && item.status !== "Снято")
    .filter((item) => item.forwardedToClient || item.status === "Ожидает собственника" || Boolean(item.ownerActionRequired || item.ownerRequest || item.escalationRequired))
    .map((item) => ({
      id: item.id,
      sourceType: "launch_item" as const,
      title: item.title,
      riskLabel: item.riskLevel,
      dueDate: item.dueDate,
      request: item.ownerActionRequired || item.ownerRequest || item.escalationReason || "Зафиксировать решение заказчика / собственника.",
      financialImpact: item.financialImpact || "Не указано",
      href: `/${entityTypeToRoute[item.type]}/${item.id}/edit`
    }));

  const needs = launchNeeds
    .filter((item) => item.forwardedToClient || item.ownerDecisionRequired || item.status === "На согласовании" || item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено")
    .map((item) => ({
      id: item.id,
      sourceType: "launch_need" as const,
      title: `Потребность: ${item.needItem}`,
      riskLabel: item.criticalForOpening ? "Высокий" : "Потребность",
      dueDate: item.deliveryDeadline || item.periodMonth,
      request: item.paymentOwner === "Не определено" ? "Определить источник оплаты." : item.ownerDecisionRequired ? "Согласовать потребность запуска." : "Подтвердить оплату / закупку.",
      financialImpact: moneyOrDash(item.remainingNeedAmount || item.totalAmount),
      href: `/launch-needs/${item.id}`
    }));

  const budget = budgetLines
    .filter((item) => item.forwardedToClient || item.ownerDecisionRequired || item.status === "На согласовании" || item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено")
    .map((item) => ({
      id: item.id,
      sourceType: "budget_line" as const,
      title: `Бюджет: ${item.itemName}`,
      riskLabel: "Бюджет",
      dueDate: item.periodMonth,
      request: item.paymentOwner === "Не определено" ? "Определить источник оплаты." : item.ownerDecisionRequired ? "Согласовать бюджетную строку." : "Подтвердить плательщика.",
      financialImpact: moneyOrDash(item.amountWithTax),
      href: `/budget/lines/${item.id}`
    }));

  const actionItems = actions
    .filter((item) => item.forwardedToClient || item.status === "Ожидает собственника" || /собственник|заказчик/i.test(item.responsible))
    .map((item) => ({
      id: item.id,
      sourceType: "action_item" as const,
      title: `Поручение: ${item.title}`,
      riskLabel: item.priority,
      dueDate: item.dueDate,
      request: item.description || "Требуется позиция заказчика / собственника.",
      financialImpact: item.comment || "Не указано",
      href: `/actions/${item.id}`
    }));

  return [...activeEntities, ...needs, ...budget, ...actionItems].toSorted((first, second) => {
    const firstCritical = /Критический|Высокий/.test(first.riskLabel) ? 1 : 0;
    const secondCritical = /Критический|Высокий/.test(second.riskLabel) ? 1 : 0;
    return secondCritical - firstCritical || new Date(first.dueDate || "2999-12-31").getTime() - new Date(second.dueDate || "2999-12-31").getTime();
  });
}

function createCriticalBlockerInput(): NewEntityInput {
  return {
    type: "blocker",
    section: "Совещание",
    title: "Критический блокер открытия",
    description: "Вопрос добавлен с экрана совещания. Уточните суть блокера, ответственного и срок закрытия.",
    status: "Под риском",
    riskLevel: "Критический",
    openingDateImpact: "Блокер может повлиять на дату открытия объекта.",
    financialImpact: "Финансовое влияние требует оценки на штабе запуска.",
    operationalRisks: "Сохраняется риск неготовности процесса к открытию.",
    owner: "Руководитель открытия",
    coOwner: "UPRO GROUP",
    dueDate: daysFromNow(3),
    ownerRequest: "Подтвердить решение по критическому блокеру.",
    uproPosition: "UPRO GROUP считает необходимым вынести блокер на штаб запуска и зафиксировать план закрытия."
  };
}

function createDecisionInput(): NewEntityInput {
  return {
    type: "decision",
    section: "Решения заказчика",
    title: "Решение заказчика / собственника",
    description: "Вопрос добавлен с экрана совещания. Уточните, какое решение требуется от заказчика / собственника.",
    status: "Ожидает собственника",
    riskLevel: "Высокий",
    openingDateImpact: "Отсутствие решения может повлиять на график запуска.",
    financialImpact: "Финансовое влияние требует подтверждения.",
    operationalRisks: "Без решения сохраняется риск задержки исполнения.",
    owner: "Заказчик / собственник",
    coOwner: "UPRO GROUP",
    dueDate: daysFromNow(3),
    ownerRequest: "Принять и зафиксировать решение заказчика / собственника.",
    uproPosition: "UPRO GROUP считает необходимым получить решение до следующего штаба запуска."
  };
}

function createUproPositionInput(): NewEntityInput {
  return {
    type: "risk",
    section: "Позиция UPRO GROUP",
    title: "Позиция UPRO GROUP по критичному вопросу",
    description: "Вопрос добавлен с экрана совещания. Уточните предмет позиции и рекомендуемое решение.",
    status: "Под риском",
    riskLevel: "Критический",
    openingDateImpact: "Вопрос может повлиять на формат или дату открытия.",
    financialImpact: "Финансовое влияние требует управленческой оценки.",
    operationalRisks: "Сохраняется операционный риск запуска без согласованной позиции.",
    owner: "UPRO GROUP",
    coOwner: "Руководитель открытия",
    dueDate: daysFromNow(3),
    ownerRequest: "Рассмотреть позицию UPRO GROUP и подтвердить решение.",
    uproPosition: "UPRO GROUP фиксирует необходимость управленческого решения по критичному вопросу."
  };
}

function createCriticalActionInput(): NewActionItemInput {
  return {
    title: "Критическое поручение по итогам совещания",
    description: "Поручение создано с экрана совещания. Уточните решение, ответственного и срок.",
    responsible: "Руководитель открытия",
    coResponsible: "UPRO GROUP",
    dueDate: daysFromNow(3),
    status: "Новое",
    priority: "Критический",
    openingDateImpact: "Поручение влияет на закрытие вопросов запуска.",
    comment: "Создано из пустого состояния блока совещания."
  };
}

function agendaFromEntity(entity: LaunchEntity): NewMeetingAgendaItemInput {
  return {
    meetingId: null,
    sourceType: "launch_item",
    sourceId: entity.id,
    title: entity.title,
    description: entity.description,
    discussionStatus: "Не обсуждалось",
    decisionText: "",
    responsible: entity.owner,
    dueDate: entity.dueDate,
    createActionRequired: entity.riskLevel === "Критический" || entity.status === "Ожидает собственника",
    createMemoRequired: entity.memoRequired || entity.needsMemo,
    forwardToClient: entity.status === "Ожидает собственника",
    includeInProtocol: true
  };
}

function agendaFromAction(action: ActionItem): NewMeetingAgendaItemInput {
  return {
    meetingId: null,
    sourceType: "action_item",
    sourceId: action.id,
    title: `Поручение: ${action.title}`,
    description: action.description,
    discussionStatus: "Не обсуждалось",
    decisionText: "",
    responsible: action.responsible,
    dueDate: action.dueDate,
    createActionRequired: false,
    createMemoRequired: action.priority === "Критический",
    forwardToClient: /собственник|заказчик/i.test(action.responsible),
    includeInProtocol: true
  };
}

function daysFromNow(days: number) {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString().slice(0, 10);
}

function moneyOrDash(value: number) {
  if (!value) return "Не указано";
  return new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value);
}

function conclusionTone(conclusion: string) {
  if (conclusion === "Открытие возможно") {
    return "success";
  }

  if (conclusion === "Открытие не рекомендуется") {
    return "danger";
  }

  return "warning";
}
