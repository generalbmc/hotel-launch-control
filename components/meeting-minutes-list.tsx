"use client";

import Link from "next/link";
import { ClipboardList, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { MeetingSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { downloadDocx, meetingMinutesToDocxParagraphs } from "@/lib/export-docx";
import { useStore } from "@/lib/store";
import type { MeetingMinutesStatus } from "@/lib/types";
import { formatDate, formatDateTime } from "@/lib/utils";

export function MeetingMinutesList() {
  const { meetingMinutes, propertySettings, brandSettings } = useStore();
  const [status, setStatus] = useState<MeetingMinutesStatus | "Все">("Все");
  const [periodFrom, setPeriodFrom] = useState("");
  const [periodTo, setPeriodTo] = useState("");
  const [query, setQuery] = useState("");
  const filteredMinutes = useMemo(
    () =>
      meetingMinutes
        .filter((minutes) => status === "Все" || minutes.status === status)
        .filter((minutes) => !periodFrom || minutes.meetingDate >= periodFrom)
        .filter((minutes) => !periodTo || minutes.meetingDate <= periodTo)
        .filter((minutes) => `${minutes.minuteNumber} ${minutes.title}`.toLowerCase().includes(query.toLowerCase()))
        .toSorted((first, second) => new Date(second.meetingDate).getTime() - new Date(first.meetingDate).getTime()),
    [meetingMinutes, periodFrom, periodTo, query, status]
  );

  return (
    <>
      <PageHeader
        title="Протоколы совещаний"
        description="Архив черновиков и направленных протоколов по запуску объекта."
        actions={
          <Link href="/meeting" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-[#174b3a]">
            <ClipboardList aria-hidden="true" />
            Открыть совещание
          </Link>
        }
      />
      <MeetingSectionTabs />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_180px_170px_170px]">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Поиск по номеру / теме</span>
            <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="ПР-2026-001 или тема" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Статус</span>
            <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as MeetingMinutesStatus | "Все")}>
              <option>Все</option>
              <option>Черновик</option>
              <option>Направлен</option>
              <option>Закрыт</option>
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Период с</span>
            <input className={inputClass} type="date" value={periodFrom} onChange={(event) => setPeriodFrom(event.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Период по</span>
            <input className={inputClass} type="date" value={periodTo} onChange={(event) => setPeriodTo(event.target.value)} />
          </label>
        </div>
      </Card>

      <div className="grid gap-4">
        {filteredMinutes.length ? (
          filteredMinutes.map((minutes) => (
            <Card key={minutes.id} className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge>{minutes.minuteNumber}</Badge>
                    <Badge tone={minutes.status === "Закрыт" ? "success" : "warning"}>{minutes.status}</Badge>
                    <Badge>{formatDate(minutes.meetingDate)}</Badge>
                  </div>
                  <h3 className="text-xl font-semibold">{minutes.title}</h3>
                  <p className="mt-2 text-sm text-muted">Создано: {formatDateTime(minutes.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/meeting-minutes/${minutes.id}`} className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
                    Открыть
                  </Link>
                  <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx(`${minutes.title}.docx`, meetingMinutesToDocxParagraphs(minutes, { property: propertySettings, brand: brandSettings }))}>
                    <Download aria-hidden="true" />
                    Скачать DOCX
                  </Button>
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Протоколов не найдено</h3>
            <p className="mt-2 text-sm text-muted">Сформируйте первый протокол или измените фильтры.</p>
          </Card>
        )}
      </div>
    </>
  );
}
