"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { COMMUNICATION_CHANNELS, COMMUNICATION_STATUSES, type CommunicationChannel, type CommunicationStatus } from "@/lib/types";
import { useReadonlyMode } from "@/lib/readonly";
import { useStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export function CommunicationsPage() {
  const { communications, updateCommunication, updateClientResponse } = useStore();
  const readonly = useReadonlyMode();
  const [channel, setChannel] = useState<CommunicationChannel | "Все">("Все");
  const [status, setStatus] = useState<CommunicationStatus | "Все">("Все");
  const [quickFilter, setQuickFilter] = useState("Все");
  const [query, setQuery] = useState("");
  const filtered = useMemo(
    () => communications
      .filter((item) => channel === "Все" || item.channel === channel)
      .filter((item) => status === "Все" || item.status === status)
      .filter((item) => quickFilter === "Все" || (quickFilter === "Ожидает ответа" ? item.status === "Отправлено" && !item.responseReceived : item.status === quickFilter))
      .filter((item) => `${item.subject} ${item.recipientName} ${item.body}`.toLowerCase().includes(query.toLowerCase()))
      .toSorted((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime()),
    [channel, communications, query, quickFilter, status]
  );

  return (
    <>
      <PageHeader title="Коммуникации" description="Внутренний журнал писем, сообщений и контактов с заказчиком / собственником по вопросам запуска." />

      <Card className="mb-4 p-4">
        <div className="mb-4 flex flex-wrap gap-2">
          {["Все", "Черновик", "Готово к отправке", "Отправлено", "Ожидает ответа", "Ответ получен", "Закрыто"].map((item) => (
            <Button key={item} data-readonly-safe="true" variant={quickFilter === item ? "primary" : "secondary"} onClick={() => setQuickFilter(item)}>
              {item === "Черновик" ? "Черновики" : item}
            </Button>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-[1fr_220px_220px]">
          <Field label="Поиск">
            <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Тема, адресат или текст" />
          </Field>
          <Field label="Канал">
            <select className={inputClass} value={channel} onChange={(event) => setChannel(event.target.value as CommunicationChannel | "Все")}>
              <option>Все</option>
              {COMMUNICATION_CHANNELS.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
          <Field label="Статус">
            <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as CommunicationStatus | "Все")}>
              <option>Все</option>
              {COMMUNICATION_STATUSES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </Field>
        </div>
      </Card>

      <div className="grid gap-4">
        {filtered.length ? filtered.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap gap-2">
                  <Badge>{item.channel}</Badge>
                  <Badge tone={item.status === "Ответ получен" || item.status === "Закрыто" ? "success" : item.status === "Черновик" ? "neutral" : "warning"}>{item.status}</Badge>
                  <Badge>{item.recipientType}</Badge>
                </div>
                <h3 className="mt-2 text-lg font-semibold">{item.subject}</h3>
                <p className="mt-1 text-sm text-muted">Адресат: {item.recipientName || "не указан"} · Дата: {formatDateTime(item.createdAt)}</p>
                <p className="mt-3 whitespace-pre-line text-sm leading-6 text-muted">{item.body}</p>
                {item.responseText ? (
                  <div className="mt-3 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm">
                    <p className="font-medium">Ответ получен {item.responseAt ? formatDateTime(item.responseAt) : ""}</p>
                    <p className="mt-1 text-muted">{item.responseText}</p>
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2 lg:max-w-[360px] lg:justify-end">
                {item.sourceType && item.sourceId ? (
                  <Link href={hrefForSource(item.sourceType, item.sourceId)} className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                    Открыть источник
                  </Link>
                ) : null}
                {(["Готово к отправке", "Отправлено", "Закрыто"] as const).map((nextStatus) => (
                  <Button key={nextStatus} variant="secondary" onClick={() => updateCommunication(item.id, { status: nextStatus, sentAt: nextStatus === "Отправлено" ? new Date().toISOString() : item.sentAt })}>
                    {nextStatus}
                  </Button>
                ))}
              </div>
            </div>
            {!readonly ? <CommunicationResponse onSave={(responseText) => {
              const timestamp = new Date().toISOString();
              updateCommunication(item.id, { status: "Ответ получен", responseReceived: true, responseText, responseAt: timestamp });
              if (item.sourceType && item.sourceId && isClientSourceType(item.sourceType)) {
                updateClientResponse(item.sourceType, item.sourceId, "Ответ получен", responseText);
              }
            }} /> : null}
          </Card>
        )) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Коммуникаций пока нет</h3>
            <p className="mt-2 text-sm text-muted">Сформируйте письмо заказчику из карточки вопроса, потребности, бюджетной строки, записки или поручения.</p>
          </Card>
        )}
      </div>
    </>
  );
}

function CommunicationResponse({ onSave }: { onSave: (responseText: string) => void }) {
  const [text, setText] = useState("");

  return (
    <div className="mt-4 grid gap-2 border-t border-border pt-4 lg:grid-cols-[1fr_auto]">
      <Field label="Ответ по сообщению">
        <textarea className={textareaClass} value={text} onChange={(event) => setText(event.target.value)} placeholder="Коротко зафиксируйте ответ заказчика / собственника" />
      </Field>
      <div className="flex items-end">
        <Button variant="secondary" onClick={() => { onSave(text); setText(""); }} disabled={!text.trim()}>
          Зафиксировать ответ
        </Button>
      </div>
    </div>
  );
}

function isClientSourceType(value: string): value is "launch_item" | "launch_need" | "budget_line" | "memo" | "action_item" | "meeting_agenda" | "launch_scenario" | "weekly_report" {
  return ["launch_item", "launch_need", "budget_line", "memo", "action_item", "meeting_agenda", "launch_scenario", "weekly_report"].includes(value);
}

function hrefForSource(sourceType: string, sourceId: string) {
  if (sourceType === "launch_need") {
    return `/launch-needs/${sourceId}`;
  }
  if (sourceType === "budget_line") {
    return `/budget/lines/${sourceId}`;
  }
  if (sourceType === "memo") {
    return `/memos/${sourceId}`;
  }
  if (sourceType === "action_item") {
    return `/actions/${sourceId}`;
  }
  if (sourceType === "meeting_agenda") {
    return "/meeting";
  }
  if (sourceType === "launch_scenario") {
    return "/launch-scenarios";
  }
  if (sourceType === "weekly_report") {
    return `/reports/${sourceId}`;
  }
  return "/dashboard";
}
