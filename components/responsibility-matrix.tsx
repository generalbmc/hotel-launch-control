"use client";

import Link from "next/link";
import { FileText, ListPlus, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { RESPONSIBILITY_ROLES, type NewResponsibilityItemInput, type ResponsibilityItem } from "@/lib/types";
import { useStore } from "@/lib/store";

const emptyResponsibility: NewResponsibilityItemInput = {
  sourceType: null,
  sourceId: null,
  direction: "",
  question: "",
  customerRole: "информируется",
  managementCompanyRole: "отвечает",
  contractorRole: "не участвует",
  departmentHeadRole: "исполняет",
  responsible: "",
  approver: "",
  informed: "",
  status: "В работе",
  comment: ""
};

export function ResponsibilityMatrix() {
  const {
    entities,
    launchNeeds,
    budgetLines,
    actions,
    responsibilityItems,
    addResponsibilityItem,
    updateResponsibilityItem,
    createResponsibilityFromSource,
    createActionFromResponsibility,
    createEntityFromResponsibility,
    createMemoFromResponsibility
  } = useStore();
  const [draft, setDraft] = useState<NewResponsibilityItemInput>(emptyResponsibility);
  const [direction, setDirection] = useState("Все");
  const [responsible, setResponsible] = useState("");
  const [status, setStatus] = useState("Все");
  const [message, setMessage] = useState("");

  const visibleItems = useMemo(
    () => responsibilityItems
      .filter((item) => direction === "Все" || item.direction === direction)
      .filter((item) => !responsible || item.responsible.toLowerCase().includes(responsible.toLowerCase()))
      .filter((item) => status === "Все" || item.status === status),
    [direction, responsibilityItems, responsible, status]
  );
  const directions = ["Все", ...Array.from(new Set(responsibilityItems.map((item) => item.direction).filter(Boolean)))];
  const sourceButtons = [
    ...entities.slice(0, 5).map((item) => ({ label: `Вопрос: ${item.title}`, type: "launch_item", id: item.id })),
    ...launchNeeds.slice(0, 5).map((item) => ({ label: `Потребность: ${item.needItem}`, type: "launch_need", id: item.id })),
    ...budgetLines.slice(0, 5).map((item) => ({ label: `Бюджет: ${item.itemName}`, type: "budget_line", id: item.id })),
    ...actions.slice(0, 5).map((item) => ({ label: `Поручение: ${item.title}`, type: "action_item", id: item.id }))
  ];

  const createManual = () => {
    if (!draft.direction.trim() || !draft.question.trim()) {
      setMessage("Укажите направление и вопрос.");
      return;
    }
    addResponsibilityItem(draft);
    setDraft(emptyResponsibility);
    setMessage("Строка матрицы ответственности создана.");
  };

  return (
    <>
      <PageHeader
        title="Матрица ответственности"
        description="Рабочая матрица ролей по вопросам запуска, потребностям, бюджету и поручениям."
      />
      <Card className="mb-4 border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">
        Раздел в доработке. В аварийной версии v1.3.2 основной рабочий контур сосредоточен на потребности запуска, бюджете, совещании и решениях заказчика.
      </Card>
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}

      <Card className="mb-4 p-4">
        <h3 className="text-lg font-semibold">Создать строку вручную</h3>
        <div className="mt-4 grid gap-3 lg:grid-cols-4">
          <Field label="Направление"><input className={inputClass} value={draft.direction} onChange={(event) => setDraft({ ...draft, direction: event.target.value })} /></Field>
          <Field label="Вопрос"><input className={inputClass} value={draft.question} onChange={(event) => setDraft({ ...draft, question: event.target.value })} /></Field>
          <Field label="Ответственный"><input className={inputClass} value={draft.responsible} onChange={(event) => setDraft({ ...draft, responsible: event.target.value })} /></Field>
          <div className="flex items-end"><Button onClick={createManual}><Plus aria-hidden="true" />Создать строку</Button></div>
          <RoleSelect label="Заказчик / собственник" value={draft.customerRole} onChange={(value) => setDraft({ ...draft, customerRole: value })} />
          <RoleSelect label="УК" value={draft.managementCompanyRole} onChange={(value) => setDraft({ ...draft, managementCompanyRole: value })} />
          <RoleSelect label="Подрядчик" value={draft.contractorRole} onChange={(value) => setDraft({ ...draft, contractorRole: value })} />
          <RoleSelect label="Руководитель службы" value={draft.departmentHeadRole} onChange={(value) => setDraft({ ...draft, departmentHeadRole: value })} />
          <div className="lg:col-span-4"><Field label="Комментарий"><textarea className={textareaClass} value={draft.comment} onChange={(event) => setDraft({ ...draft, comment: event.target.value })} /></Field></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {sourceButtons.map((item) => (
            <Button key={`${item.type}-${item.id}`} variant="secondary" onClick={() => {
              const created = createResponsibilityFromSource(item.type, item.id);
              setMessage(created ? "Строка из источника добавлена в матрицу." : "Не удалось создать строку из источника.");
            }}>
              <ListPlus aria-hidden="true" />
              {item.label}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Field label="Направление">
            <select className={inputClass} value={direction} onChange={(event) => setDirection(event.target.value)}>
              {directions.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Ответственный"><input className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)} placeholder="Поиск по ответственному" /></Field>
          <Field label="Статус">
            <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}>
              {["Все", "В работе", "Ожидает собственника", "На согласовании", "Закрыто"].map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
        </div>
      </Card>

      <div className="grid gap-4">
        {visibleItems.length ? visibleItems.map((item) => (
          <ResponsibilityCard
            key={item.id}
            item={item}
            onUpdate={updateResponsibilityItem}
            onAction={createActionFromResponsibility}
            onEntity={createEntityFromResponsibility}
            onMemo={createMemoFromResponsibility}
          />
        )) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Строк матрицы пока нет</h3>
            <p className="mt-2 text-sm text-muted">Создайте строку вручную или добавьте её из вопроса запуска, потребности, бюджета или поручения.</p>
          </Card>
        )}
      </div>
    </>
  );
}

function ResponsibilityCard({
  item,
  onUpdate,
  onAction,
  onEntity,
  onMemo
}: {
  item: ResponsibilityItem;
  onUpdate: (id: string, patch: Partial<ResponsibilityItem>) => void;
  onAction: (id: string) => unknown;
  onEntity: (id: string) => unknown;
  onMemo: (id: string) => unknown;
}) {
  return (
    <Card className="p-4">
      <div className="flex flex-col gap-3 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge>{item.direction || "Без направления"}</Badge>
            <Badge tone={item.status === "Закрыто" ? "success" : item.status === "Ожидает собственника" ? "warning" : "neutral"}>{item.status}</Badge>
            {item.sourceType ? <Badge>{item.sourceType}</Badge> : null}
          </div>
          <h3 className="mt-2 text-lg font-semibold">{item.question}</h3>
          <p className="mt-1 text-sm text-muted">Ответственный: {item.responsible || "не указан"} · Согласующий: {item.approver || "не указан"} · Информируется: {item.informed || "не указано"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => onAction(item.id)}>Создать поручение</Button>
          <Button variant="secondary" onClick={() => onEntity(item.id)}>Создать вопрос запуска</Button>
          <Button variant="secondary" onClick={() => onMemo(item.id)}><FileText aria-hidden="true" />Служебная записка</Button>
          {item.linkedActionItemId ? <Link className="inline-flex min-h-9 items-center rounded-md border border-border px-3 py-2 text-sm font-medium" href={`/actions/${item.linkedActionItemId}`}>Открыть поручение</Link> : null}
        </div>
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <RoleSelect label="Заказчик / собственник" value={item.customerRole} onChange={(value) => onUpdate(item.id, { customerRole: value })} />
        <RoleSelect label="УК" value={item.managementCompanyRole} onChange={(value) => onUpdate(item.id, { managementCompanyRole: value })} />
        <RoleSelect label="Подрядчик" value={item.contractorRole} onChange={(value) => onUpdate(item.id, { contractorRole: value })} />
        <RoleSelect label="Руководитель службы" value={item.departmentHeadRole} onChange={(value) => onUpdate(item.id, { departmentHeadRole: value })} />
        <Field label="Ответственный"><input className={inputClass} value={item.responsible} onChange={(event) => onUpdate(item.id, { responsible: event.target.value })} /></Field>
        <Field label="Согласующий"><input className={inputClass} value={item.approver} onChange={(event) => onUpdate(item.id, { approver: event.target.value })} /></Field>
        <Field label="Статус"><input className={inputClass} value={item.status} onChange={(event) => onUpdate(item.id, { status: event.target.value })} /></Field>
        <Field label="Информируется"><input className={inputClass} value={item.informed} onChange={(event) => onUpdate(item.id, { informed: event.target.value })} /></Field>
        <div className="md:col-span-2 xl:col-span-4"><Field label="Комментарий"><textarea className={textareaClass} value={item.comment} onChange={(event) => onUpdate(item.id, { comment: event.target.value })} /></Field></div>
      </div>
    </Card>
  );
}

function RoleSelect({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {RESPONSIBILITY_ROLES.map((role) => <option key={role}>{role}</option>)}
      </select>
    </Field>
  );
}
