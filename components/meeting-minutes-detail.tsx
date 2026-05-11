"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Copy, Download, Send, UserCheck } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { MeetingSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { downloadDocx, meetingMinutesToDocxParagraphs, meetingPackageToDocxParagraphs } from "@/lib/export-docx";
import { MEETING_OBJECT_NAME, getMeetingData, meetingMinutesToText } from "@/lib/meeting";
import { useStore } from "@/lib/store";
import type { ActionItem, Memo } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

export function MeetingMinutesDetail({ id }: { id: string }) {
  const {
    meetingMinutes,
    meetingMinuteMemos,
    meetingMinuteActions,
    memos,
    actions,
    entities,
    departments,
    launchNeeds,
    budgetLines,
    propertySettings,
    brandSettings,
    updateMeetingMinutes
  } = useStore();
  const [approvedBy, setApprovedBy] = useState("");
  const minutes = meetingMinutes.find((item) => item.id === id);

  if (!minutes) {
    return (
      <>
        <PageHeader title="Протокол совещания" description="Протокол не найден." />
        <MeetingSectionTabs />
        <Link href="/meeting-minutes" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          К протоколам
        </Link>
      </>
    );
  }

  const text = meetingMinutesToText(minutes);
  const linkedMemos = meetingMinuteMemos
    .filter((link) => link.meetingMinuteId === minutes.id)
    .map((link) => memos.find((memo) => memo.id === link.memoId))
    .filter((memo): memo is NonNullable<typeof memo> => Boolean(memo));
  const linkedActions = meetingMinuteActions
    .filter((link) => link.meetingMinuteId === minutes.id)
    .map((link) => actions.find((action) => action.id === link.actionItemId))
    .filter((action): action is NonNullable<typeof action> => Boolean(action));
  const meetingData = getMeetingData({ entities, departments, memos, actions });

  return (
    <>
      <PageHeader
        title="Протокол совещания"
        description="Документный вид протокола по запуску объекта."
        actions={
          <>
            <Link href="/meeting-minutes" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              <ArrowLeft aria-hidden="true" />
              К списку
            </Link>
            <Button variant="secondary" onClick={() => navigator.clipboard.writeText(text)}>
              <Copy aria-hidden="true" />
              Скопировать текст
            </Button>
            <Button data-readonly-safe="true" onClick={() => void downloadDocx(`${minutes.title}.docx`, meetingMinutesToDocxParagraphs(minutes, { property: propertySettings, brand: brandSettings }))}>
              <Download aria-hidden="true" />
              Скачать DOCX
            </Button>
            <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx(`Пакет-${minutes.minuteNumber}.docx`, meetingPackageToDocxParagraphs({
              minutes,
              departments,
              criticalBlockers: meetingData.criticalBlockers,
              ownerDecisions: meetingData.ownerDecisions,
              memos: linkedMemos,
              actions: linkedActions,
              launchNeeds,
              budgetLines,
              settings: { property: propertySettings, brand: brandSettings }
            }))}>
              <Download aria-hidden="true" />
              Скачать пакет совещания DOCX
            </Button>
          </>
        }
      />
      <MeetingSectionTabs />

      <div className="mb-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => updateMeetingMinutes(minutes.id, { status: "Направлен" })} disabled={minutes.status === "Направлен" || minutes.status === "Закрыт"}>
          <Send aria-hidden="true" />
          Отметить как направленный
        </Button>
        <Button variant="secondary" onClick={() => updateMeetingMinutes(minutes.id, { status: "Закрыт" })} disabled={minutes.status === "Закрыт"}>
          <CheckCircle2 aria-hidden="true" />
          Отметить как закрытый
        </Button>
        <div className="flex min-w-[280px] flex-1 gap-2">
          <input
            className={inputClass}
            value={approvedBy}
            onChange={(event) => setApprovedBy(event.target.value)}
            placeholder="Утверждающий"
          />
          <Button variant="secondary" onClick={() => updateMeetingMinutes(minutes.id, { approvedBy })}>
            <UserCheck aria-hidden="true" />
            Зафиксировать утверждающего
          </Button>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="bg-foreground p-6 text-white">
          <p className="text-sm text-white/65">{MEETING_OBJECT_NAME}</p>
          <h2 className="mt-2 text-2xl font-semibold">{minutes.minuteNumber} · {minutes.title}</h2>
          <div className="mt-4 flex flex-wrap gap-2">
            <Badge tone={minutes.status === "Закрыт" ? "success" : "warning"}>{minutes.status}</Badge>
            <Badge>{formatDate(minutes.meetingDate)}</Badge>
            {minutes.approvedBy ? <Badge>утвердил: {minutes.approvedBy}</Badge> : null}
            {minutes.sentAt ? <Badge>направлен: {formatDateTime(minutes.sentAt)}</Badge> : null}
            {minutes.closedAt ? <Badge>закрыт: {formatDateTime(minutes.closedAt)}</Badge> : null}
          </div>
          <p className="mt-4 text-sm text-white/65">Создано: {formatDateTime(minutes.createdAt)}</p>
        </div>

        <div className="p-6 print:p-0">
          <DocumentSection title="1. Краткий управленческий вывод UPRO GROUP" value={minutes.summary} />
          <DocumentSection title="2. Позиция UPRO GROUP" value={minutes.uproPosition || "Позиция UPRO GROUP не зафиксирована отдельным блоком."} />
          <DocumentSection title="3. Решения, необходимые от заказчика / собственника" value={minutes.ownerDecisions || minutes.decisions} />
          <DocumentSection title="4. Вопросы, влияющие на дату открытия" value={extractSection(minutes.risks, "Вопросы, влияющие на дату открытия") || "Вопросы, влияющие на дату открытия, не выделены отдельным блоком."} />
          <DocumentSection title="5. Вопросы, влияющие на бюджет запуска" value={extractSection(minutes.risks, "Вопросы, влияющие на бюджет запуска") || "Вопросы, влияющие на бюджет запуска, не выделены отдельным блоком."} />
          <LinkedMemos items={linkedMemos} />
          <LinkedActions items={linkedActions} />
          <DocumentSection title="8. Следующие шаги" value={minutes.nextSteps} />
        </div>
      </Card>
    </>
  );
}

function LinkedMemos({ items }: { items: Memo[] }) {
  return (
    <section className="border-b border-border py-5">
      <h3 className="text-lg font-semibold">6. Связанные служебные записки</h3>
      <div className="mt-3 grid gap-2">
        {items.length ? (
          items.map((memo) => (
            <Link key={memo.id} href={`/memos/${memo.id}`} className="rounded-md border border-border p-3 text-sm hover:bg-surface-muted">
              <div className="flex flex-wrap gap-2">
                <Badge>{memo.memoNumber}</Badge>
                <Badge tone={memo.status === "Закрыта" ? "success" : "warning"}>{memo.status}</Badge>
              </div>
              <p className="mt-2 font-medium">{memo.title}</p>
              <p className="mt-1 text-muted">Адресат: {memo.recipient}. Срок ответа: {formatDate(memo.responseDueDate)}</p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">Связанных служебных записок нет.</p>
        )}
      </div>
    </section>
  );
}

function LinkedActions({ items }: { items: ActionItem[] }) {
  return (
    <section className="border-b border-border py-5">
      <h3 className="text-lg font-semibold">7. Связанные поручения</h3>
      <div className="mt-3 grid gap-2">
        {items.length ? (
          items.map((action) => (
            <Link key={action.id} href={`/actions/${action.id}`} className="rounded-md border border-border p-3 text-sm hover:bg-surface-muted">
              <div className="flex flex-wrap gap-2">
                <Badge tone={action.priority === "Критический" ? "danger" : "warning"}>{action.priority}</Badge>
                <Badge>{action.status}</Badge>
              </div>
              <p className="mt-2 font-medium">{action.title}</p>
              <p className="mt-1 text-muted">
                Ответственный: {action.responsible}. Срок: {formatDate(action.dueDate)}. Источник: {action.sourceType ? `${action.sourceType} / ${action.sourceId}` : "вручную"}.
              </p>
            </Link>
          ))
        ) : (
          <p className="text-sm text-muted">Связанных поручений нет.</p>
        )}
      </div>
    </section>
  );
}

function extractSection(text: string, title: string) {
  const lines = text.split("\n");
  const start = lines.findIndex((line) => line.replace(":", "") === title);
  if (start === -1) {
    return "";
  }

  const next = lines.findIndex((line, index) => index > start && line.endsWith(":"));
  return lines.slice(start + 1, next === -1 ? undefined : next).join("\n").trim();
}

function DocumentSection({ title, value }: { title: string; value: string }) {
  return (
    <section className="border-b border-border py-5 last:border-b-0">
      <h3 className="text-lg font-semibold">{title}</h3>
      <div className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">{value}</div>
    </section>
  );
}
