"use client";

import Link from "next/link";
import { FileText, Send } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { getMemoSection, getMemoSubject } from "@/lib/memo-title";
import { useStore } from "@/lib/store";
import { formatDate, formatDateTime } from "@/lib/utils";
import { getLaunchItemFlags } from "@/lib/status";
import type { MemoStatus } from "@/lib/types";

export function MemosPageContent() {
  const { memos, entities, generateMemo } = useStore();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<MemoStatus | "Все">("Все");
  const [responsible, setResponsible] = useState("");
  const [dueUntil, setDueUntil] = useState("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [onlyOwner, setOnlyOwner] = useState(false);
  const pendingEntities = entities.filter((entity) => getLaunchItemFlags(entity).needsMemo);
  const statuses = Array.from(new Set(memos.map((memo) => memo.status)));
  const filteredMemos = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return memos
      .filter((memo) => status === "Все" || memo.status === status)
      .filter((memo) => !responsible || memo.recipient.toLowerCase().includes(responsible.toLowerCase()))
      .filter((memo) => !dueUntil || memo.responseDueDate <= dueUntil)
      .filter((memo) => !onlyOverdue || (new Date(memo.responseDueDate) < today && memo.status !== "Закрыта"))
      .filter((memo) => !onlyCritical || memo.type.includes("крит") || memo.title.toLowerCase().includes("крит"))
      .filter((memo) => !onlyOwner || memo.recipient.toLowerCase().includes("собствен"))
      .filter((memo) => `${memo.memoNumber} ${memo.title} ${memo.essence}`.toLowerCase().includes(query.toLowerCase()));
  }, [dueUntil, memos, onlyCritical, onlyOverdue, onlyOwner, query, responsible, status]);

  return (
    <>
      <PageHeader
        title="Служебные записки"
        description="Автоматически сформированные записки по блокерам, рискам, решениям, бюджету, договорам, закупкам и подрядчикам."
      />
      <OwnerPackageSectionTabs />

      {pendingEntities.length ? (
        <Card className="mb-6 p-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Есть вопросы, по которым нужна записка</h3>
              <p className="mt-1 text-sm text-muted">Можно сформировать их пакетно из текущих карточек.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {pendingEntities.slice(0, 3).map((entity) => (
                <Button key={entity.id} variant="secondary" onClick={() => generateMemo(entity.id)}>
                  <Send aria-hidden="true" />
                  {entity.title}
                </Button>
              ))}
            </div>
          </div>
        </Card>
      ) : null}

      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_170px_190px_170px]">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Поиск</span>
            <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Номер, тема или суть" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Статус</span>
            <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as MemoStatus | "Все")}>
              <option>Все</option>
              {statuses.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Ответственный</span>
            <input className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)} placeholder="Адресат" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Срок до</span>
            <input className={inputClass} type="date" value={dueUntil} onChange={(event) => setDueUntil(event.target.value)} />
          </label>
        </div>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={onlyOverdue} onChange={(event) => setOnlyOverdue(event.target.checked)} />
            Только просроченные
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={onlyCritical} onChange={(event) => setOnlyCritical(event.target.checked)} />
            Только критические
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={onlyOwner} onChange={(event) => setOnlyOwner(event.target.checked)} />
            Только ожидающие заказчика / собственника
          </label>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Номер</th>
                <th className="px-4 py-3">Раздел / служба</th>
                <th className="px-4 py-3">Тема</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Срок ответа</th>
                <th className="px-4 py-3">Адресат</th>
              </tr>
            </thead>
            <tbody>
        {filteredMemos.length ? (
          filteredMemos.map((memo) => {
            const source = entities.find((entity) => entity.id === memo.sourceId);
            const section = getMemoSection(memo, source);
            const subject = getMemoSubject(memo, source);
            return (
              <tr key={memo.id} className="border-t border-border align-top hover:bg-surface-muted/60">
                <td className="px-4 py-3 font-semibold">
                  <Link href={`/memos/${memo.id}`} className="text-primary">{memo.memoNumber}</Link>
                </td>
                <td className="px-4 py-3">{section}</td>
                <td className="px-4 py-3">
                  <Link href={`/memos/${memo.id}`} className="font-medium">{subject}</Link>
                  <p className="mt-1 line-clamp-2 text-xs text-muted">{memo.essence}</p>
                </td>
                <td className="px-4 py-3"><Badge tone="warning">{memo.status}</Badge></td>
                <td className="px-4 py-3">{formatDate(memo.responseDueDate)}</td>
                <td className="px-4 py-3">{memo.recipient}</td>
              </tr>
            );
          })
        ) : (
          <tr><td colSpan={6} className="p-8 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-md bg-accent-soft text-primary">
              <FileText aria-hidden="true" />
            </div>
            <h3 className="mt-4 text-lg font-semibold">Служебных записок пока нет</h3>
            <p className="mt-2 text-sm text-muted">
              Сформируйте записку из блокера, риска или другого вопроса штаба запуска.
            </p>
          </td></tr>
        )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
