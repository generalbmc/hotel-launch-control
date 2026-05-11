"use client";

import Link from "next/link";
import { FileSpreadsheet, Plus } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ACTION_PRIORITIES, ACTION_STATUSES, type ActionPriority, type ActionStatus } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function ActionsPageContent() {
  const { actions, addAction } = useStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ActionStatus | "Все">("Все");
  const [priority, setPriority] = useState<ActionPriority | "Все">("Все");
  const [responsible, setResponsible] = useState("");
  const [dueUntil, setDueUntil] = useState("");
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [onlyOwner, setOnlyOwner] = useState(false);

  const filtered = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return actions
      .filter((item) => status === "Все" || item.status === status)
      .filter((item) => priority === "Все" || item.priority === priority)
      .filter((item) => !responsible || item.responsible.toLowerCase().includes(responsible.toLowerCase()))
      .filter((item) => !dueUntil || item.dueDate <= dueUntil)
      .filter((item) => !onlyOverdue || (new Date(item.dueDate) < today && item.status !== "Закрыто" && item.status !== "Снято"))
      .filter((item) => !onlyCritical || item.priority === "Критический")
      .filter((item) => !onlyOwner || item.status === "Ожидает собственника")
      .filter((item) => `${item.title} ${item.description}`.toLowerCase().includes(query.toLowerCase()));
  }, [actions, dueUntil, onlyCritical, onlyOverdue, onlyOwner, priority, query, responsible, status]);

  const importExcel = async (file: File) => {
    const XLSX = await import("xlsx");
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

    rows.forEach((row) => {
      const title = getCell(row, ["title", "Название", "Поручение"]);
      if (!title) {
        return;
      }

      addAction({
        title,
        description: getCell(row, ["description", "Описание"]) || "Импортировано из Excel.",
        responsible: getCell(row, ["responsible", "Ответственный"]) || "Не назначен",
        coResponsible: getCell(row, ["co_responsible", "Соисполнитель"]) || "UPRO GROUP",
        dueDate: normalizeExcelDate(row["due_date"] ?? row["Срок"]) || new Date().toISOString().slice(0, 10),
        status: normalizeStatus(getCell(row, ["status", "Статус"])),
        priority: normalizePriority(getCell(row, ["priority", "Приоритет"])),
        openingDateImpact: getCell(row, ["opening_date_impact", "Влияние на дату открытия"]) || "",
        comment: getCell(row, ["comment", "Комментарий"]) || "Импортировано из Excel."
      });
    });

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <>
      <PageHeader
        title="Поручения"
        description="Контроль конкретных действий, ответственных и сроков по запуску объекта."
        actions={
          <>
            <input
              ref={inputRef}
              className="hidden"
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) {
                  void importExcel(file);
                }
              }}
            />
            <Button variant="secondary" onClick={() => inputRef.current?.click()}>
              <FileSpreadsheet aria-hidden="true" />
              Импорт Excel
            </Button>
            <Link href="/actions/new" className="inline-flex min-h-10 items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-[#174b3a]">
              <Plus aria-hidden="true" />
              Создать поручение
            </Link>
          </>
        }
      />

      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_170px_170px_190px_170px]">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Поиск</span>
            <input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Название или описание" />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Статус</span>
            <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as ActionStatus | "Все")}>
              <option>Все</option>
              {ACTION_STATUSES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Уровень риска</span>
            <select className={inputClass} value={priority} onChange={(event) => setPriority(event.target.value as ActionPriority | "Все")}>
              <option>Все</option>
              {ACTION_PRIORITIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Ответственный</span>
            <input className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)} />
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

      <div className="grid gap-4">
        {filtered.length ? (
          filtered.map((action) => (
            <Link key={action.id} href={`/actions/${action.id}`}>
              <Card className="p-4 transition hover:-translate-y-0.5 hover:shadow-md">
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div>
                    <div className="mb-2 flex flex-wrap gap-2">
                      <Badge tone={action.status === "Закрыто" ? "success" : action.status === "Просрочено" ? "danger" : "warning"}>{action.status}</Badge>
                      <Badge tone={action.priority === "Критический" ? "danger" : action.priority === "Высокий" ? "warning" : "neutral"}>{action.priority}</Badge>
                      <Badge>срок {formatDate(action.dueDate)}</Badge>
                    </div>
                    <h3 className="text-lg font-semibold">{action.title}</h3>
                    <p className="mt-1 text-sm text-muted">{action.description}</p>
                  </div>
                  <div className="text-sm text-muted">{action.responsible}</div>
                </div>
              </Card>
            </Link>
          ))
        ) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Поручений нет</h3>
            <p className="mt-2 text-sm text-muted">Создайте поручение вручную, из записки или импортируйте Excel.</p>
          </Card>
        )}
      </div>
    </>
  );
}

function getCell(row: Record<string, unknown>, keys: string[]) {
  const key = keys.find((candidate) => row[candidate] !== undefined);
  return key ? String(row[key] ?? "").trim() : "";
}

function normalizeStatus(value: string): ActionStatus {
  return ACTION_STATUSES.includes(value as ActionStatus) ? (value as ActionStatus) : "Новое";
}

function normalizePriority(value: string): ActionPriority {
  return ACTION_PRIORITIES.includes(value as ActionPriority) ? (value as ActionPriority) : "Средний";
}

function normalizeExcelDate(value: unknown) {
  if (!value) {
    return "";
  }

  if (typeof value === "number") {
    const date = new Date(Math.round((value - 25569) * 86400 * 1000));
    return date.toISOString().slice(0, 10);
  }

  return String(value).slice(0, 10);
}
