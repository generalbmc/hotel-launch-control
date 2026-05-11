"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ClipboardCopy, Download, ListPlus, MailCheck, MessageSquareReply } from "lucide-react";
import { useMemo, useState } from "react";
import { AuditHistory } from "@/components/audit-history";
import { ClientActions } from "@/components/client-actions";
import { ClientStatusBlock } from "@/components/client-status-block";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, EntityActionsMenu, Field, textareaClass } from "@/components/ui";
import { downloadDocx, memoToDocxParagraphs } from "@/lib/export-docx";
import { getMemoDisplayTitle } from "@/lib/memo-title";
import { useStore } from "@/lib/store";
import { formatDate, formatDateTime } from "@/lib/utils";

const sections = [
  ["1. Основание для записки", "essence"],
  ["2. Текущее состояние вопроса", "currentState"],
  ["3. Влияние на дату открытия", "openingDateImpact"],
  ["4. Финансовое влияние", "financialImpact"],
  ["5. Операционные риски", "operationalRisks"],
  ["6. Позиция UPRO GROUP", "uproPosition"],
  ["7. Предложение UPRO GROUP", "uproProposal"],
  ["8. Что требуется от заказчика / собственника", "ownerRequest"],
  ["9. Срок принятия решения", "decisionDeadline"],
  ["10. Приложения", "attachments"]
] as const;

export function MemoDetail({ id }: { id: string }) {
  const router = useRouter();
  const { memos, entities, updateMemo, createActionFromMemo, propertySettings, brandSettings } = useStore();
  const [copied, setCopied] = useState(false);
  const memo = memos.find((item) => item.id === id);
  const sourceEntity = memo ? entities.find((item) => item.id === memo.sourceId) : undefined;
  const displayTitle = memo ? getMemoDisplayTitle(memo, sourceEntity) : "";
  const documentSettings = { property: propertySettings, brand: brandSettings };

  const memoText = useMemo(() => {
    if (!memo) {
      return "";
    }

    return [
      `Служебная записка ${memo.memoNumber}`,
      displayTitle,
      `Кому: ${memo.recipient}`,
      `От кого: ${memo.sender}`,
      `Объект: ${memo.object}`,
      `Статус: ${memo.status}`,
      `Тип: ${memo.type}`,
      "",
      ...sections.flatMap(([title, key]) => [
        title,
        key === "decisionDeadline" ? formatDate(memo[key]) : memo[key],
        ""
      ]),
      "Решение заказчика / собственника",
      memo.ownerDecision || "Ответ пока не получен."
    ].join("\n");
  }, [displayTitle, memo]);

  if (!memo) {
    return (
      <>
        <PageHeader title="Служебная записка" description="Записка не найдена в текущем демо-хранилище." />
        <OwnerPackageSectionTabs />
        <Link href="/memos" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          Вернуться к списку
        </Link>
      </>
    );
  }

  const copyMemo = async () => {
    await navigator.clipboard.writeText(memoText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const createAction = () => {
    const action = createActionFromMemo(memo.id);
    if (action) {
      router.push(`/actions/${action.id}`);
    }
  };

  return (
    <>
      <PageHeader
        title="Просмотр служебной записки"
        description="Документ сформирован автоматически по шаблону MVP и готов к проверке перед отправкой заказчику / собственнику."
        actions={
          <>
            <Link href="/memos" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              <ArrowLeft aria-hidden="true" />
              Все записки
            </Link>
            <EntityActionsMenu>
              <Button variant="secondary" onClick={copyMemo}><ClipboardCopy aria-hidden="true" />{copied ? "Скопировано" : "Скопировать текст"}</Button>
              <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx(`${memo.memoNumber}.docx`, memoToDocxParagraphs(memo, displayTitle, documentSettings))}><Download aria-hidden="true" />Скачать DOCX</Button>
              <Button variant="secondary" onClick={createAction}><ListPlus aria-hidden="true" />Создать поручение из записки</Button>
              <Button onClick={() => updateMemo(memo.id, { status: "Направлена" })}><MailCheck aria-hidden="true" />Отметить как направленную</Button>
              <Button variant="secondary" onClick={() => updateMemo(memo.id, { status: "Ответ получен" })}><MessageSquareReply aria-hidden="true" />Ответ получен</Button>
              <ClientActions sourceType="memo" sourceId={memo.id} />
            </EntityActionsMenu>
          </>
        }
      />
      <OwnerPackageSectionTabs />

      <Card className="overflow-hidden bg-[#fbfaf6]">
        <div className="border-b border-border bg-[#18231f] p-6 text-white print:bg-white print:text-foreground">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-sm text-white/65 print:text-muted">{memo.memoNumber} · {memo.object}</p>
              <h3 className="mt-2 text-2xl font-semibold">{displayTitle}</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge tone={memo.status === "Направлена" || memo.status === "Ответ получен" ? "success" : "warning"}>{memo.status}</Badge>
              <Badge>{memo.type}</Badge>
            </div>
          </div>
          <p className="mt-4 text-sm text-white/65 print:text-muted">Создано: {formatDateTime(memo.createdAt)}</p>
        </div>

        <article className="mx-auto max-w-4xl p-5 sm:p-8">
          <div className="rounded-md border border-border bg-white p-5 shadow-sm sm:p-8">
            <div className="mb-8 border-b border-border pb-5">
              <p className="text-sm font-semibold uppercase tracking-wide text-muted">Служебная записка {memo.memoNumber}</p>
              <h4 className="mt-2 text-2xl font-semibold leading-tight">{displayTitle}</h4>
              <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted">Кому</dt>
                  <dd className="font-medium">{memo.recipient}</dd>
                </div>
                <div>
                  <dt className="text-muted">От кого</dt>
                  <dd className="font-medium">{memo.sender}</dd>
                </div>
                <div>
                  <dt className="text-muted">Дата</dt>
                  <dd className="font-medium">{formatDate(memo.createdAt)}</dd>
                </div>
                <div>
                  <dt className="text-muted">Срок ответа</dt>
                  <dd className="font-medium">{formatDate(memo.responseDueDate)}</dd>
                </div>
              </dl>
            </div>
            <div className="grid gap-5">
              {sections.map(([title, key]) => (
                <section key={key} className="border-b border-border pb-5 last:border-b-0 last:pb-0">
                  <h4 className="text-base font-semibold">{title}</h4>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    {key === "decisionDeadline" ? formatDate(memo[key]) : memo[key]}
                  </p>
                </section>
              ))}
            </div>

            <section className="mt-6 rounded-md border border-border bg-surface-muted p-4">
              <Field label="Решение заказчика / собственника">
                <textarea
                  className={textareaClass}
                  value={memo.ownerDecision ?? ""}
                  onChange={(event) => updateMemo(memo.id, { ownerDecision: event.target.value })}
                  placeholder="Зафиксируйте полученное решение, комментарий или поручение"
                />
              </Field>
            </section>
            <section className="mt-6">
              <ClientStatusBlock item={memo} />
            </section>
          </div>
        </article>
      </Card>
      <div className="mt-6">
        <RelatedRecordsPanel sourceType="memo" sourceId={memo.id} />
      </div>
      <div className="mt-6">
        <AuditHistory entityType="memo" entityId={memo.id} />
      </div>
    </>
  );
}
