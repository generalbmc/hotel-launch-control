"use client";

import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { downloadDocx, weeklyReportToDocxParagraphs } from "@/lib/export-docx";
import { useStore } from "@/lib/store";
import { formatDate, formatDateTime } from "@/lib/utils";

export function ReportsList() {
  const { weeklyReports, memos, propertySettings, brandSettings } = useStore();
  const [type, setType] = useState("Все");
  const [status, setStatus] = useState("Все");
  const [forwarded, setForwarded] = useState("Все");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const reportTypes = ["Все", ...Array.from(new Set(weeklyReports.map((item) => item.reportType || "Еженедельный отчёт руководителя открытия")))];
  const statuses = ["Все", ...Array.from(new Set(weeklyReports.map((item) => item.status)))];
  const filteredReports = useMemo(
    () => weeklyReports
      .filter((report) => type === "Все" || report.reportType === type)
      .filter((report) => status === "Все" || report.status === status)
      .filter((report) => forwarded === "Все" || (forwarded === "Передано" ? report.forwardedToClient : !report.forwardedToClient))
      .filter((report) => !from || report.periodEnd >= from)
      .filter((report) => !to || report.periodStart <= to),
    [forwarded, from, status, to, type, weeklyReports]
  );

  return (
    <>
      <PageHeader
        title="Сохранённые отчёты"
        description="Архив еженедельных отчётов заказчику / собственнику по объекту."
        actions={
          <Link href="/reports/weekly-owner-report" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-[#174b3a]">
            <FileText aria-hidden="true" />
            Подготовить отчёт
          </Link>
        }
      />
      <OwnerPackageSectionTabs />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-5">
          <label className="flex flex-col gap-1.5 text-sm font-medium"><span>Тип</span><select className={inputClass} value={type} onChange={(event) => setType(event.target.value)}>{reportTypes.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium"><span>Статус</span><select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}>{statuses.map((item) => <option key={item}>{item}</option>)}</select></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium"><span>Передано заказчику</span><select className={inputClass} value={forwarded} onChange={(event) => setForwarded(event.target.value)}><option>Все</option><option>Передано</option><option>Не передано</option></select></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium"><span>Период с</span><input className={inputClass} type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
          <label className="flex flex-col gap-1.5 text-sm font-medium"><span>Период по</span><input className={inputClass} type="date" value={to} onChange={(event) => setTo(event.target.value)} /></label>
        </div>
      </Card>

      <div className="grid gap-4">
        {filteredReports.length ? (
          filteredReports.map((report) => (
            <Card key={report.id} className="p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="mb-2 flex flex-wrap gap-2">
                    <Badge>{report.reportNumber}</Badge>
                    <Badge>{report.reportType}</Badge>
                    <Badge>{report.versionLabel}</Badge>
                    <Badge tone="warning">{report.status}</Badge>
                    {report.forwardedToClient ? <Badge tone="warning">передано заказчику</Badge> : null}
                    <Badge>{formatDate(report.periodStart)} — {formatDate(report.periodEnd)}</Badge>
                  </div>
                  <h3 className="text-xl font-semibold">{report.title}</h3>
                  <p className="mt-2 text-sm text-muted">Создано: {formatDateTime(report.createdAt)} · Сформировал: {report.generatedBy}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/reports/${report.id}`} className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
                    Открыть
                  </Link>
                  <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx(`${report.reportNumber}.docx`, weeklyReportToDocxParagraphs(report.body, { property: propertySettings, brand: brandSettings }))}>
                    <Download aria-hidden="true" />
                    Скачать DOCX
                  </Button>
                </div>
              </div>
              <div className="mt-4 rounded-md border border-border bg-surface-muted p-3">
                <h4 className="text-sm font-semibold">Приложенные служебные записки</h4>
                <div className="mt-3 flex flex-col gap-2">
                  {report.memoIds.length ? (
                    report.memoIds.map((memoId) => {
                      const memo = memos.find((item) => item.id === memoId);
                      if (!memo) {
                        return (
                          <p key={memoId} className="text-sm text-muted">
                            Записка не найдена: {memoId}
                          </p>
                        );
                      }

                      return (
                        <Link key={memo.id} href={`/memos/${memo.id}`} className="flex flex-wrap items-center gap-2 rounded-md bg-white px-3 py-2 text-sm hover:bg-surface">
                          <Badge>{memo.memoNumber}</Badge>
                          <Badge tone={memo.status === "Направлена" ? "success" : "warning"}>{memo.status}</Badge>
                          <span className="font-medium">{memo.title}</span>
                        </Link>
                      );
                    })
                  ) : (
                    <p className="text-sm text-muted">Служебные записки не приложены.</p>
                  )}
                </div>
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Сохранённых отчётов пока нет</h3>
            <p className="mt-2 text-sm text-muted">Сохраните отчёт на странице еженедельного отчёта заказчику / собственнику.</p>
          </Card>
        )}
      </div>
    </>
  );
}
