"use client";

import Link from "next/link";
import { Banknote, CheckCircle2, CheckSquare, Edit3, FileText, MessageSquarePlus, Send, SlidersHorizontal, UserCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ClientActions } from "@/components/client-actions";
import { ClientStatusBlock } from "@/components/client-status-block";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { EntityCreateForm } from "@/components/entity-create-form";
import { AuditHistory } from "@/components/audit-history";
import { PageHeader } from "@/components/page-header";
import { RiskBadge, StatusBadge } from "@/components/status-badge";
import { Badge, Button, Card, EntityActionsMenu, Field, inputClass, textareaClass } from "@/components/ui";
import { entityTypeToRoute } from "@/lib/routes";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import { RISK_LEVELS, STATUSES, type EntityType, type RiskLevel, type Status } from "@/lib/types";
import { daysUntil, formatDate } from "@/lib/utils";

const createNounByType: Record<EntityType, string> = {
  blocker: "блокер",
  risk: "риск",
  decision: "решение",
  "budget-change": "изменение бюджета",
  staffing: "запись по персоналу",
  department: "готовность службы",
  document: "документ",
  contract: "договор",
  procurement: "закупку",
  "contractor-note": "замечание"
};

export function EntityPage({
  title,
  description,
  type
}: {
  title: string;
  description: string;
  type: EntityType;
}) {
  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={<EntityCreateForm type={type} noun={createNounByType[type]} />}
      />
      <EntityList type={type} />
    </>
  );
}

export function EntityList({ type, limit }: { type: EntityType; limit?: number }) {
  const { getEntitiesByType } = useStore();
  const [status, setStatus] = useState<Status | "Все">("Все");
  const [risk, setRisk] = useState<RiskLevel | "Все">("Все");
  const [query, setQuery] = useState("");
  const [responsible, setResponsible] = useState("");
  const [dueUntil, setDueUntil] = useState("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [onlyOwner, setOnlyOwner] = useState(false);
  const entities = getEntitiesByType(type);

  const filtered = useMemo(() => {
    return entities
      .filter((entity) => status === "Все" || entity.status === status)
      .filter((entity) => risk === "Все" || entity.riskLevel === risk)
      .filter((entity) => !responsible || entity.owner.toLowerCase().includes(responsible.toLowerCase()))
      .filter((entity) => !dueUntil || entity.dueDate <= dueUntil)
      .filter((entity) => !onlyOverdue || getLaunchItemFlags(entity).isOverdue)
      .filter((entity) => !onlyCritical || getLaunchItemFlags(entity).isCritical)
      .filter((entity) => !onlyOwner || getLaunchItemFlags(entity).needsOwnerAttention)
      .filter((entity) => {
        const haystack = `${entity.title} ${entity.description} ${entity.section} ${entity.owner}`.toLowerCase();
        return haystack.includes(query.toLowerCase());
      })
      .slice(0, limit);
  }, [dueUntil, entities, limit, onlyCritical, onlyOverdue, onlyOwner, query, responsible, risk, status]);

  return (
    <div className="flex flex-col gap-4">
      {!limit ? (
        <Card className="p-4">
          <div className="grid gap-3 lg:grid-cols-[1fr_190px_190px_190px_170px]">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span className="flex items-center gap-2">
                <SlidersHorizontal aria-hidden="true" />
                Поиск
              </span>
              <input
                className={inputClass}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Название, описание, раздел или ответственный"
              />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Статус</span>
              <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as Status | "Все")}>
                <option>Все</option>
                {STATUSES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Риск</span>
              <select className={inputClass} value={risk} onChange={(event) => setRisk(event.target.value as RiskLevel | "Все")}>
                <option>Все</option>
                {RISK_LEVELS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Ответственный</span>
              <input className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)} placeholder="ФИО или роль" />
            </label>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Срок до</span>
              <input className={inputClass} type="date" value={dueUntil} onChange={(event) => setDueUntil(event.target.value)} />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyOverdue} onChange={(event) => setOnlyOverdue(event.target.checked)} />
              Только просроченные
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyCritical} onChange={(event) => setOnlyCritical(event.target.checked)} />
              Только критические
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={onlyOwner} onChange={(event) => setOnlyOwner(event.target.checked)} />
              Только ожидающие заказчика / собственника
            </label>
          </div>
        </Card>
      ) : null}

      {filtered.length ? (
        filtered.map((entity) => <EntityCard key={entity.id} entityId={entity.id} />)
      ) : (
        <Card className="p-8 text-center">
          <h3 className="text-lg font-semibold">Записей нет</h3>
          <p className="mt-2 text-sm text-muted">Создайте первую запись или измените фильтры.</p>
        </Card>
      )}
    </div>
  );
}

export function EntityCard({ entityId }: { entityId: string }) {
  const { entities, memos, actions, budgetLines, generateMemo, updateEntity, addComment, createActionFromEntity, createBudgetLineFromEntity, addAgendaFromSource } = useStore();
  const [commentOpen, setCommentOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [ownerDecision, setOwnerDecision] = useState("");
  const [ownerDecisionDate, setOwnerDecisionDate] = useState("");
  const [ownerDecisionComment, setOwnerDecisionComment] = useState("");
  const [todayStatus, setTodayStatus] = useState("");
  const [todayUpdate, setTodayUpdate] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [lastUpdatedBy, setLastUpdatedBy] = useState("UPRO GROUP");
  const [actionMessage, setActionMessage] = useState("");
  const [budgetMessage, setBudgetMessage] = useState("");
  const entity = entities.find((item) => item.id === entityId);

  useEffect(() => {
    if (!entity) {
      return;
    }

    setOwnerDecision(entity.ownerDecision ?? "");
    setOwnerDecisionDate(entity.ownerDecisionDate ?? "");
    setOwnerDecisionComment(entity.ownerDecisionComment ?? "");
    setTodayStatus(entity.todayStatus ?? entity.status);
    setTodayUpdate(entity.todayUpdate ?? "");
    setNextStep(entity.nextStep ?? "");
    setLastUpdatedBy(entity.lastUpdatedBy ?? "UPRO GROUP");
  }, [entity]);

  if (!entity) {
    return null;
  }

  const existingMemo = memos.find((memo) => memo.sourceId === entity.id);
  const existingAction = actions.find((action) => action.sourceType === entity.type && action.sourceId === entity.id);
  const existingBudgetLine = budgetLines.find((line) => line.sourceId === entity.id);
  const dueDays = daysUntil(entity.dueDate);
  const flags = getLaunchItemFlags(entity);
  const route = entityTypeToRoute[entity.type];

  const submitComment = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    addComment(entity.id, comment);
    setComment("");
    setCommentOpen(false);
  };

  const fixOwnerDecision = () => {
    updateEntity(entity.id, {
      ownerDecision,
      ownerDecisionDate,
      ownerDecisionComment
    });
  };

  const createAction = () => {
    const action = createActionFromEntity(entity.id);
    if (action) {
      setActionMessage(`Поручение создано: ${action.title}`);
    }
  };

  const updateTodayStatus = () => {
    updateEntity(entity.id, {
      todayStatus,
      todayUpdate,
      nextStep,
      lastUpdatedBy,
      lastStatusUpdateAt: new Date().toISOString()
    });
  };

  const createBudgetLine = () => {
    const line = createBudgetLineFromEntity(entity.id);
    if (line) {
      setBudgetMessage(`Бюджетная строка создана: ${line.itemName}`);
    }
  };

  return (
    <Card className="p-4 leading-relaxed">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div className="min-w-0">
          <div className="mb-3 flex flex-wrap gap-2">
            <StatusBadge status={entity.status} />
            <RiskBadge level={entity.riskLevel} />
            <Badge>{entity.section}</Badge>
            {flags.isOverdue ? <Badge tone="danger">просрочено</Badge> : null}
            {flags.needsOwnerAttention ? <Badge tone="warning">решение заказчика</Badge> : null}
            {flags.needsMemo ? <Badge tone="warning">нужна записка</Badge> : null}
            <Badge tone={dueDays < 0 ? "danger" : dueDays <= 3 ? "warning" : "neutral"}>
              срок: {formatDate(entity.dueDate)}
            </Badge>
          </div>
          <h3 className="text-xl font-semibold">{entity.title}</h3>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-muted">{entity.description}</p>
        </div>

        <div className="shrink-0">
          <EntityActionsMenu>
          <Link href={`/${route}/${entity.id}/edit`} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-surface-muted">
            <Edit3 aria-hidden="true" /> Редактировать
          </Link>
          {existingMemo ? (
            <Link href={`/memos/${existingMemo.id}`} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-surface-muted">
              <FileText aria-hidden="true" /> Открыть записку
            </Link>
          ) : (
            <Button onClick={() => generateMemo(entity.id)}>
              <Send aria-hidden="true" />
              Сформировать служебную записку
            </Button>
          )}
          <Button variant="secondary" onClick={() => updateEntity(entity.id, { status: "Закрыто" })} disabled={entity.status === "Закрыто"}>
            <CheckCircle2 aria-hidden="true" />
            Отметить как закрыто
          </Button>
          <Button variant="secondary" onClick={() => updateEntity(entity.id, { status: "Ожидает собственника" })}>
            <UserCheck aria-hidden="true" />
            Ожидает заказчика
          </Button>
          {existingAction ? (
            <Link href={`/actions/${existingAction.id}`} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium leading-tight hover:bg-surface-muted">
              <CheckSquare aria-hidden="true" />
              Открыть поручение
            </Link>
          ) : (
            <Button variant="secondary" onClick={createAction}>
              <CheckSquare aria-hidden="true" />
              Создать поручение
            </Button>
          )}
          <Button variant="ghost" onClick={() => setCommentOpen((value) => !value)}>
            <MessageSquarePlus aria-hidden="true" />
            Добавить комментарий
          </Button>
          {existingBudgetLine ? (
            <Link href="/budget/lines" className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium leading-tight hover:bg-surface-muted">
              <Banknote aria-hidden="true" />
              Открыть бюджет
            </Link>
          ) : (
            <Button variant="secondary" onClick={createBudgetLine}>
              <Banknote aria-hidden="true" />
              Создать бюджетную строку
            </Button>
          )}
          <Button variant="secondary" onClick={() => addAgendaFromSource("launch_item", entity.id)}>Добавить в совещание</Button>
          <ClientActions sourceType="launch_item" sourceId={entity.id} />
          </EntityActionsMenu>
        </div>
      </div>

      <dl className="mt-5 grid gap-3 border-t border-border pt-4 md:grid-cols-2 xl:grid-cols-4">
        <Info label="Ответственный" value={entity.owner} />
        <Info label="Соисполнитель" value={entity.coOwner} />
        <Info label="Влияние на открытие" value={entity.openingDateImpact} />
        <Info label="Финансовое влияние" value={entity.financialImpact} />
        <Info label="Операционные риски" value={entity.operationalRisks} />
        <Info label="Что требуется от заказчика / собственника" value={entity.ownerRequest} />
        <Info label="Позиция UPRO GROUP" value={entity.uproPosition} />
        <Info label="Рекомендация UPRO GROUP" value={entity.uproRecommendation} />
        <Info label="Эскалация" value={entity.escalationRequired ? entity.escalationReason || "Требуется эскалация" : "Не требуется"} />
        <Info label="Статус записки" value={entity.memoStatus} />
      </dl>

      {actionMessage ? (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-success">
          {actionMessage}
        </div>
      ) : null}

      {budgetMessage ? (
        <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-success">
          {budgetMessage}
        </div>
      ) : null}

      <div className="mt-4 rounded-md border border-border bg-white p-4">
        <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
          <div>
            <h4 className="text-base font-semibold">Статус на сегодня</h4>
            <p className="mt-1 text-sm text-muted">
              Последнее обновление: {entity.lastStatusUpdateAt ? formatDate(entity.lastStatusUpdateAt) : "не обновлялось"} · {entity.lastUpdatedBy || "не указано"}
            </p>
          </div>
          <Button variant="secondary" onClick={updateTodayStatus}>Обновить статус на сегодня</Button>
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-2">
          <Field label="Статус на сегодня">
            <input className={inputClass} value={todayStatus} onChange={(event) => setTodayStatus(event.target.value)} placeholder="Краткий текущий статус" />
          </Field>
          <Field label="Кто обновил">
            <input className={inputClass} value={lastUpdatedBy} onChange={(event) => setLastUpdatedBy(event.target.value)} />
          </Field>
          <Field label="Что изменилось">
            <textarea className={textareaClass} value={todayUpdate} onChange={(event) => setTodayUpdate(event.target.value)} />
          </Field>
          <Field label="Следующий шаг">
            <textarea className={textareaClass} value={nextStep} onChange={(event) => setNextStep(event.target.value)} />
          </Field>
        </div>
      </div>

      <div className="mt-4">
        <ClientStatusBlock item={entity} />
      </div>

      <div className="mt-4">
        <RelatedRecordsPanel sourceType="launch_item" sourceId={entity.id} compact />
      </div>

      <div className="mt-4 rounded-md border border-border bg-surface-muted p-4">
        <div className="flex flex-col gap-1 md:flex-row md:items-start md:justify-between">
          <div>
            <h4 className="text-base font-semibold">Решение заказчика / собственника</h4>
            <p className="mt-1 text-sm text-muted">Фиксация решения по вопросу для штаба запуска и последующего отчёта.</p>
          </div>
          {entity.ownerDecision ? <Badge tone="success">решение зафиксировано</Badge> : <Badge tone="warning">ожидает решения</Badge>}
        </div>
        <div className="mt-4 grid gap-4 lg:grid-cols-[1fr_180px]">
          <Field label="Решение">
            <textarea
              className={textareaClass}
              value={ownerDecision}
              onChange={(event) => setOwnerDecision(event.target.value)}
              placeholder="Коротко зафиксируйте принятое решение, выбранный сценарий или отказ"
            />
          </Field>
          <Field label="Дата решения">
            <input className={inputClass} type="date" value={ownerDecisionDate} onChange={(event) => setOwnerDecisionDate(event.target.value)} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Комментарий">
            <textarea
              className={textareaClass}
              value={ownerDecisionComment}
              onChange={(event) => setOwnerDecisionComment(event.target.value)}
              placeholder="Контекст совещания, условия решения, ограничения бюджета или срока"
            />
          </Field>
        </div>
        <div className="mt-4 flex justify-end">
          <Button onClick={fixOwnerDecision}>Зафиксировать решение</Button>
        </div>
      </div>

      {commentOpen ? (
        <form className="mt-4 flex flex-col gap-3 border-t border-border pt-4" onSubmit={submitComment}>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Комментарий</span>
            <textarea
              className="min-h-20 rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15"
              value={comment}
              onChange={(event) => setComment(event.target.value)}
              placeholder="Короткое обновление по статусу, звонку, письму или договоренности"
            />
          </label>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setCommentOpen(false)}>
              Отмена
            </Button>
            <Button type="submit">Сохранить комментарий</Button>
          </div>
        </form>
      ) : null}

      {entity.comments?.length ? (
        <div className="mt-4 border-t border-border pt-4">
          <h4 className="text-sm font-semibold">Комментарии</h4>
          <div className="mt-3 grid gap-2">
            {entity.comments.slice(0, 3).map((item) => (
              <div key={item.id} className="rounded-md bg-surface-muted p-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span>{item.author}</span>
                  <span>{formatDate(item.createdAt)}</span>
                </div>
                <p className="mt-1 text-sm leading-5">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-4">
        <AuditHistory entityType="launch_item" entityId={entity.id} />
      </div>
    </Card>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-5">{value || "Не указано"}</dd>
    </div>
  );
}
