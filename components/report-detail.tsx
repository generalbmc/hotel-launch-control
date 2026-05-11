"use client";

import Link from "next/link";
import { Download, MailPlus, SendToBack, Save } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, EntityActionsMenu, Field, inputClass, textareaClass } from "@/components/ui";
import { downloadDocx, weeklyReportToDocxParagraphs } from "@/lib/export-docx";
import { useStore } from "@/lib/store";
import { formatDate, formatDateTime } from "@/lib/utils";

export function ReportDetail({ id }: { id: string }) {
  const {
    weeklyReports,
    memos,
    budgetLines,
    launchNeeds,
    entities,
    propertySettings,
    brandSettings,
    updateWeeklyReport,
    forwardToClient,
    createCommunicationForSource
  } = useStore();
  const report = weeklyReports.find((item) => item.id === id);
  const [summary, setSummary] = useState(report?.summary ?? "");
  const [status, setStatus] = useState(report?.status ?? "Черновик");
  const linked = useMemo(() => {
    if (!report) {
      return { memos: [], budgetLines: [], launchNeeds: [], decisions: [] };
    }
    return {
      memos: memos.filter((item) => report.memoIds.includes(item.id)),
      budgetLines: budgetLines.filter((item) => report.budgetLineIds.includes(item.id)),
      launchNeeds: launchNeeds.filter((item) => report.launchNeedIds.includes(item.id)),
      decisions: entities.filter((item) => report.decisionIds.includes(item.id))
    };
  }, [budgetLines, entities, launchNeeds, memos, report]);

  if (!report) {
    return (
      <>
        <PageHeader title="Отчёт" description="Отчёт не найден." />
        <Link href="/reports" className="inline-flex min-h-10 items-center rounded-md border border-border px-4 py-2 text-sm font-medium">К списку отчётов</Link>
      </>
    );
  }

  const currentText = report.body.replace(report.summary, summary);
  const save = () => {
    updateWeeklyReport(report.id, { summary, status, body: currentText });
  };

  return (
    <>
      <PageHeader
        title={report.title}
        description={`${report.reportNumber} · ${formatDate(report.periodStart)} — ${formatDate(report.periodEnd)}`}
        actions={
          <EntityActionsMenu>
            <Button variant="secondary" onClick={save}><Save aria-hidden="true" />Сохранить</Button>
            <Button variant="secondary" onClick={() => forwardToClient("weekly_report", report.id)}><SendToBack aria-hidden="true" />Передать заказчику</Button>
            <Button variant="secondary" onClick={() => createCommunicationForSource("weekly_report", report.id)}><MailPlus aria-hidden="true" />Письмо заказчику</Button>
            <Button data-readonly-safe="true" onClick={() => void downloadDocx(`${report.reportNumber}.docx`, weeklyReportToDocxParagraphs(currentText, { property: propertySettings, brand: brandSettings }))}><Download aria-hidden="true" />Скачать DOCX</Button>
          </EntityActionsMenu>
        }
      />
      <OwnerPackageSectionTabs />
      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card className="bg-[#fbfaf6] p-5">
          <article className="mx-auto max-w-4xl rounded-md border border-border bg-white p-6 shadow-sm">
            <div className="flex flex-wrap gap-2">
              <Badge>{report.reportType}</Badge>
              <Badge tone={status === "Закрыт" ? "success" : "warning"}>{status}</Badge>
              {report.forwardedToClient ? <Badge tone="warning">передано заказчику</Badge> : null}
            </div>
            <h2 className="mt-3 text-2xl font-semibold">{report.title}</h2>
            <p className="mt-2 text-sm text-muted">{propertySettings.name} · создано {formatDateTime(report.createdAt)}</p>
            <section className="mt-6">
              <h3 className="text-lg font-semibold">Краткий вывод UPRO GROUP</h3>
              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-muted">{summary}</p>
            </section>
            <section className="mt-6 border-t border-border pt-5">
              <h3 className="text-lg font-semibold">Текст отчёта</h3>
              <pre className="mt-3 whitespace-pre-wrap rounded-md bg-surface-muted p-4 text-sm leading-6">{currentText}</pre>
            </section>
          </article>
        </Card>

        <aside className="flex flex-col gap-4">
          <Card className="p-4">
            <h3 className="text-lg font-semibold">Редактирование</h3>
            <div className="mt-4 grid gap-3">
              <Field label="Статус">
                <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value)}>
                  <option>Черновик</option>
                  <option>Направлен</option>
                  <option>Закрыт</option>
                </select>
              </Field>
              <Field label="Краткий вывод">
                <textarea className={textareaClass} value={summary} onChange={(event) => setSummary(event.target.value)} />
              </Field>
            </div>
          </Card>
          <RelatedRecordsPanel sourceType="weekly_report" sourceId={report.id} />
          <LinkedList title="Связанные служебные записки" items={linked.memos.map((item) => ({ href: `/memos/${item.id}`, title: `${item.memoNumber}: ${item.title}` }))} />
          <LinkedList title="Связанные бюджетные строки" items={linked.budgetLines.map((item) => ({ href: `/budget/lines/${item.id}`, title: item.itemName }))} />
          <LinkedList title="Связанные потребности" items={linked.launchNeeds.map((item) => ({ href: `/launch-needs/${item.id}`, title: item.needItem }))} />
          <LinkedList title="Связанные решения заказчика" items={linked.decisions.map((item) => ({ href: `/${item.type === "risk" ? "risks" : item.type === "blocker" ? "blockers" : "decisions"}/${item.id}/edit`, title: item.title }))} />
        </aside>
      </div>
    </>
  );
}

function LinkedList({ title, items }: { title: string; items: Array<{ href: string; title: string }> }) {
  return (
    <Card className="p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      <div className="mt-3 grid gap-2">
        {items.length ? items.map((item) => <Link key={item.href} href={item.href} className="text-sm font-medium text-primary">{item.title}</Link>) : <p className="text-sm text-muted">Нет связей.</p>}
      </div>
    </Card>
  );
}
