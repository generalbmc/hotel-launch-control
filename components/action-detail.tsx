"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Download, Edit3 } from "lucide-react";
import { AuditHistory } from "@/components/audit-history";
import { ClientActions } from "@/components/client-actions";
import { ClientStatusBlock } from "@/components/client-status-block";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { Badge, Button, Card, EntityActionsMenu } from "@/components/ui";
import { actionToDocxParagraphs, downloadDocx } from "@/lib/export-docx";
import { useStore } from "@/lib/store";
import { formatDate, formatDateTime } from "@/lib/utils";

export function ActionDetail({ id }: { id: string }) {
  const { actions, updateAction, addAgendaFromSource } = useStore();
  const action = actions.find((item) => item.id === id);

  if (!action) {
    return (
      <>
        <PageHeader title="Поручение" description="Поручение не найдено." />
        <Link href="/actions" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          К поручениям
        </Link>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Карточка поручения"
        description="Контроль выполнения поручения, сроков и влияния на дату открытия."
        actions={
          <>
            <Link href="/actions" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              <ArrowLeft aria-hidden="true" />
              К списку
            </Link>
            <EntityActionsMenu>
              <Link href={`/actions/${action.id}/edit`} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-surface-muted"><Edit3 aria-hidden="true" /> Редактировать</Link>
              <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx(`Поручение-${action.id}.docx`, actionToDocxParagraphs(action))}><Download aria-hidden="true" />Скачать DOCX</Button>
              <Button variant="secondary" onClick={() => addAgendaFromSource("action_item", action.id)}>Добавить в совещание</Button>
              <Button onClick={() => updateAction(action.id, { status: "Закрыто" })}><CheckCircle2 aria-hidden="true" />Закрыть</Button>
              <ClientActions sourceType="action_item" sourceId={action.id} />
            </EntityActionsMenu>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <Card className="p-5">
          <div className="flex flex-wrap gap-2">
            <Badge tone={action.status === "Закрыто" ? "success" : action.status === "Просрочено" ? "danger" : "warning"}>{action.status}</Badge>
            <Badge tone={action.priority === "Критический" ? "danger" : action.priority === "Высокий" ? "warning" : "neutral"}>{action.priority}</Badge>
            <Badge>срок {formatDate(action.dueDate)}</Badge>
          </div>
          <h3 className="mt-4 text-2xl font-semibold">{action.title}</h3>
          <p className="mt-3 text-sm leading-6 text-muted">{action.description}</p>

          <dl className="mt-6 grid gap-4 md:grid-cols-2">
            <Info label="Ответственный" value={action.responsible} />
            <Info label="Соисполнитель" value={action.coResponsible} />
            <Info label="Влияние на дату открытия" value={action.openingDateImpact || "Не указано"} />
            <Info label="Комментарий" value={action.comment || "Нет комментария"} />
            <Info label="Создано" value={formatDateTime(action.createdAt)} />
            <Info label="Закрыто" value={action.closedAt ? formatDateTime(action.closedAt) : "Не закрыто"} />
          </dl>
          <div className="mt-6">
            <ClientStatusBlock item={action} />
          </div>
        </Card>
        <aside className="grid gap-4 content-start">
          <RelatedRecordsPanel sourceType="action_item" sourceId={action.id} />
          <AuditHistory entityType="action_item" entityId={action.id} />
        </aside>
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-5">{value}</dd>
    </div>
  );
}
