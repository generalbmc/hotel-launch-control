"use client";

import Link from "next/link";
import { Download } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, textareaClass } from "@/components/ui";
import { calculateCashGap, money } from "@/lib/budget";
import { downloadDocx } from "@/lib/export-docx";
import { useReadonlyMode } from "@/lib/readonly";
import { useStore } from "@/lib/store";
import type { ClientStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import type { ClientSourceType } from "@/lib/client-communications";

type ClientPortalItem = {
  id: string;
  sourceType: ClientSourceType;
  typeLabel: string;
  title: string;
  amount?: number;
  dueDate?: string | null;
  status: string;
  request: string;
  href: string;
  forwarded: boolean;
  clientStatus?: string | null;
  clientResponse?: string | null;
  clientResponseAt?: string | null;
  category: "decision" | "payment" | "budget" | "memo" | "action" | "agenda" | "scenario" | "report" | "response";
};

export function ClientPortalPage() {
  const { entities, launchNeeds, budgetLines, memos, actions, meetingAgendaItems, launchScenarios, weeklyReports, propertySettings, brandSettings, updateClientResponse } = useStore();
  const readonly = useReadonlyMode();
  const items = useMemo<ClientPortalItem[]>(() => {
    const activeEntities = entities
      .filter((item) => item.status !== "Закрыто" && item.status !== "Снято")
      .filter((item) => item.forwardedToClient || item.status === "Ожидает собственника")
      .map((item) => ({
        id: item.id,
        sourceType: "launch_item" as const,
        typeLabel: "Вопрос запуска",
        title: item.title,
        dueDate: item.dueDate,
        status: item.status,
        request: item.ownerActionRequired || item.ownerRequest || item.escalationReason || "Требуется решение заказчика / собственника.",
        href: `/${routeForEntity(item.type)}/${item.id}/edit`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "decision" as const
      }));

    const needItems = launchNeeds
      .filter((item) => item.forwardedToClient || item.ownerDecisionRequired || item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено" || item.status === "На согласовании")
      .map((item) => ({
        id: item.id,
        sourceType: "launch_need" as const,
        typeLabel: "Потребность",
        title: item.needItem,
        amount: item.remainingNeedAmount || item.totalAmount,
        dueDate: item.deliveryDeadline || item.periodMonth,
        status: item.status,
        request: item.paymentOwner === "Не определено" ? "Определить источник оплаты." : item.paymentOwner === "Собственник" ? "Согласовать оплату / закупку." : "Согласовать потребность запуска.",
        href: `/launch-needs/${item.id}`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "payment" as const
      }));

    const budgetItems = budgetLines
      .filter((item) => item.forwardedToClient || item.ownerDecisionRequired || item.paymentOwner === "Собственник" || item.paymentOwner === "Не определено" || item.status === "На согласовании")
      .map((item) => ({
        id: item.id,
        sourceType: "budget_line" as const,
        typeLabel: "Бюджет",
        title: item.itemName,
        amount: item.amountWithTax,
        dueDate: item.periodMonth,
        status: item.status,
        request: item.paymentOwner === "Не определено" ? "Определить источник оплаты." : item.ownerDecisionRequired ? "Согласовать бюджетную строку." : "Подтвердить оплату / закупку.",
        href: `/budget/lines/${item.id}`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "budget" as const
      }));

    const memoItems = memos
      .filter((item) => item.forwardedToClient || item.status === "На согласовании" || item.status === "Направлена")
      .map((item) => ({
        id: item.id,
        sourceType: "memo" as const,
        typeLabel: "Служебная записка",
        title: `${item.memoNumber} — ${item.title}`,
        dueDate: item.responseDueDate,
        status: item.status,
        request: item.ownerRequest,
        href: `/memos/${item.id}`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "memo" as const
      }));

    const actionItems = actions
      .filter((item) => item.forwardedToClient || item.status === "Ожидает собственника" || /собственник|заказчик/i.test(item.responsible))
      .map((item) => ({
        id: item.id,
        sourceType: "action_item" as const,
        typeLabel: "Поручение",
        title: item.title,
        dueDate: item.dueDate,
        status: item.status,
        request: item.description,
        href: `/actions/${item.id}`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "action" as const
      }));

    const agendaItems = meetingAgendaItems
      .filter((item) => item.forwardedToClient || item.forwardToClient || item.discussionStatus === "Передано заказчику")
      .map((item) => ({
        id: item.id,
        sourceType: "meeting_agenda" as const,
        typeLabel: "Повестка совещания",
        title: item.title,
        dueDate: item.dueDate,
        status: item.discussionStatus,
        request: item.decisionText || item.description || "Требуется позиция заказчика / собственника по пункту повестки.",
        href: "/meeting",
        forwarded: Boolean(item.forwardedToClient || item.forwardToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "agenda" as const
      }));

    const scenarioItems = launchScenarios
      .filter((item) => item.forwardedToClient)
      .map((item) => ({
        id: item.id,
        sourceType: "launch_scenario" as const,
        typeLabel: "Сценарий запуска",
        title: item.name,
        dueDate: null,
        status: item.status,
        request: item.conditions || "Согласовать сценарий запуска.",
        href: "/launch-scenarios",
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "scenario" as const
      }));

    const reportItems = weeklyReports
      .filter((item) => item.forwardedToClient)
      .map((item) => ({
        id: item.id,
        sourceType: "weekly_report" as const,
        typeLabel: "Отчёт",
        title: `${item.reportNumber} — ${item.title}`,
        dueDate: item.periodEnd,
        status: item.status,
        request: item.summary,
        href: `/reports/${item.id}`,
        forwarded: Boolean(item.forwardedToClient),
        clientStatus: item.clientStatus,
        clientResponse: item.clientResponse,
        clientResponseAt: item.clientResponseAt,
        category: "report" as const
      }));

    return [...activeEntities, ...needItems, ...budgetItems, ...memoItems, ...actionItems, ...agendaItems, ...scenarioItems, ...reportItems];
  }, [actions, budgetLines, entities, launchNeeds, launchScenarios, meetingAgendaItems, memos, weeklyReports]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const kpis = {
    decisions: items.filter((item) => item.category === "decision").length,
    payments: items.filter((item) => item.category === "payment" || (item.amount ?? 0) > 0).length,
    agreement: items.filter((item) => item.status === "На согласовании" || item.clientStatus === "Ожидает ответа").length,
    overdue: items.filter((item) => item.dueDate && new Date(item.dueDate) < today && item.status !== "Закрыто").length,
    responses: items.filter((item) => item.clientStatus === "Ответ получен" || item.clientStatus === "Согласовано" || item.clientStatus === "Отклонено").length,
    amount: items.reduce((total, item) => total + (item.amount ?? 0), 0)
  };
  const cashGap = calculateCashGap(budgetLines, launchNeeds);

  const downloadPackage = () => {
    const paragraphs = [
      { text: "Пакет заказчика", heading: true },
      { text: `Дата: ${formatDate(new Date().toISOString())}` },
      { text: `Объект: ${propertySettings.name}` },
      { text: `Статус документа: рабочий пакет` },
      { text: brandSettings.documentSignature },
      { text: "" },
      { text: "Краткий вывод", heading: true },
      { text: `${brandSettings.companyName} фиксирует ${items.length} вопросов для заказчика / собственника. Сумма к согласованию: ${money(kpis.amount)}. Потребность в финансировании: ${money(cashGap.total)}.` },
      ...sectionDocx("Вопросы на решение", items.filter((item) => item.category === "decision" || item.category === "action" || item.category === "agenda" || item.category === "scenario")),
      ...sectionDocx("Оплаты / закупки на согласование", items.filter((item) => item.category === "payment" || item.category === "budget")),
      ...sectionDocx("Служебные записки и отчёты", items.filter((item) => item.category === "memo" || item.category === "report")),
      ...sectionDocx("Сроки ответа", items.filter((item) => item.dueDate).toSorted((first, second) => new Date(first.dueDate || "").getTime() - new Date(second.dueDate || "").getTime()).slice(0, 12)),
      { text: "Контакт UPRO GROUP", heading: true },
      { text: `${brandSettings.contactPerson || brandSettings.companyName}${brandSettings.position ? `, ${brandSettings.position}` : ""}. Email: ${brandSettings.email || "не указан"}. Телефон: ${brandSettings.phone || "не указан"}.` }
    ];
    void downloadDocx("Пакет-заказчика.docx", paragraphs);
  };

  return (
    <>
      <PageHeader
        title="Окно заказчика"
        description="Внешний управленческий срез: только решения, оплаты, согласования и вручную переданные заказчику вопросы."
        actions={<Button data-readonly-safe="true" onClick={downloadPackage}><Download aria-hidden="true" />Скачать пакет заказчика DOCX</Button>}
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {[
          ["Требует решений", kpis.decisions],
          ["Требует оплаты / закупки", kpis.payments],
          ["На согласовании", kpis.agreement],
          ["Просрочено", kpis.overdue],
          ["Ответ получен", kpis.responses],
          ["Сумма к согласованию", money(kpis.amount)]
        ].map(([label, value]) => (
          <Card key={label} className="p-3">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5">
        <ClientSection title="Требует решения" items={items.filter((item) => item.category === "decision")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Требует оплаты / закупки" items={items.filter((item) => item.category === "payment")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Бюджетные вопросы" items={items.filter((item) => item.category === "budget")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Служебные записки" items={items.filter((item) => item.category === "memo")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Поручения заказчику" items={items.filter((item) => item.category === "action")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Вопросы из повестки совещания" items={items.filter((item) => item.category === "agenda")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Сценарии запуска" items={items.filter((item) => item.category === "scenario")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Отчёты" items={items.filter((item) => item.category === "report")} readonly={readonly} onResponse={updateClientResponse} />
        <ClientSection title="Ответы заказчика" items={items.filter((item) => item.clientResponse || item.clientStatus === "Ответ получен" || item.clientStatus === "Согласовано" || item.clientStatus === "Отклонено" || item.clientStatus === "Нужна встреча")} readonly={readonly} onResponse={updateClientResponse} />
      </div>
    </>
  );
}

function ClientSection({ title, items, readonly, onResponse }: { title: string; items: ClientPortalItem[]; readonly: boolean; onResponse: (sourceType: ClientSourceType, sourceId: string, status: ClientStatus | string, response: string) => void }) {
  return (
    <Card className="overflow-hidden">
      <div className="border-b border-border p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">{title}</h3>
          <Badge tone={items.length ? "warning" : "success"}>{items.length}</Badge>
        </div>
      </div>
      <div className="grid gap-3 p-4">
        {items.length ? items.map((item) => <ClientItemCard key={`${item.sourceType}-${item.id}-${title}`} item={item} readonly={readonly} onResponse={onResponse} />) : <p className="text-sm text-muted">Нет вопросов в этом разделе.</p>}
      </div>
    </Card>
  );
}

function ClientItemCard({ item, readonly, onResponse }: { item: ClientPortalItem; readonly: boolean; onResponse: (sourceType: ClientSourceType, sourceId: string, status: ClientStatus | string, response: string) => void }) {
  const [response, setResponse] = useState(item.clientResponse ?? "");

  return (
    <div className="rounded-md border border-border bg-surface p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap gap-2">
            <Badge>{item.typeLabel}</Badge>
            <Badge tone={item.clientStatus === "Согласовано" ? "success" : item.clientStatus === "Отклонено" ? "danger" : item.forwarded ? "warning" : "neutral"}>{item.clientStatus || "Не передано"}</Badge>
            <Badge>{item.status}</Badge>
          </div>
          <h4 className="mt-2 text-base font-semibold">{item.title}</h4>
          <p className="mt-1 text-sm leading-6 text-muted">{item.request}</p>
          <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
            {item.amount ? <span>Сумма: {money(item.amount)}</span> : null}
            <span>Срок: {item.dueDate ? formatDate(item.dueDate) : "не указан"}</span>
            {item.clientResponseAt ? <span>Ответ: {formatDate(item.clientResponseAt)}</span> : null}
          </div>
        </div>
        <Link href={item.href} className="inline-flex min-h-9 shrink-0 items-center justify-center rounded-md border border-border bg-white px-3 py-2 text-sm font-medium hover:bg-surface-muted">
          Открыть
        </Link>
      </div>
      {!readonly ? <div className="mt-3 grid gap-2 lg:grid-cols-[1fr_auto]">
        <Field label="Ответ заказчика / собственника">
          <textarea className={textareaClass} value={response} onChange={(event) => setResponse(event.target.value)} placeholder="Зафиксируйте ответ, решение или комментарий" />
        </Field>
        <div className="flex flex-wrap content-end gap-2">
          <Button variant="secondary" onClick={() => onResponse(item.sourceType, item.id, "Ответ получен", response || "Ответ зафиксирован")}>
            Зафиксировать ответ
          </Button>
          {(["Ответ получен", "Согласовано", "Отклонено", "Нужна встреча"] as const).map((status) => (
            <Button key={status} variant="secondary" onClick={() => onResponse(item.sourceType, item.id, status, response || status)}>
              {status}
            </Button>
          ))}
        </div>
      </div> : null}
    </div>
  );
}

function sectionDocx(title: string, items: ClientPortalItem[]) {
  return [
    { text: title, heading: true },
    ...(items.length ? items.map((item) => ({
      text: `${item.typeLabel}: ${item.title}. Сумма: ${item.amount ? money(item.amount) : "не указана"}. Срок: ${item.dueDate ? formatDate(item.dueDate) : "не указан"}. Требуется: ${item.request}.`
    })) : [{ text: "Нет вопросов." }])
  ];
}

function routeForEntity(type: string) {
  const map: Record<string, string> = {
    blocker: "blockers",
    risk: "risks",
    decision: "decisions",
    "budget-change": "budget-changes",
    document: "documents",
    contract: "contracts",
    procurement: "procurement",
    "contractor-note": "contractors",
    staffing: "staffing",
    department: "departments"
  };
  return map[type] || "dashboard";
}
