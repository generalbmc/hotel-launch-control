"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Banknote, CheckCircle2, Download, FileText, ListPlus, Plus, Save, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { ClientActions } from "@/components/client-actions";
import { ClientStatusBlock } from "@/components/client-status-block";
import { PageHeader } from "@/components/page-header";
import { RelatedRecordsPanel } from "@/components/related-records-panel";
import { LaunchNeedsSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, EmptyState, EntityActionsMenu, Field, inputClass, textareaClass } from "@/components/ui";
import { calculateLaunchNeedKpis, calculateLaunchNeedRemaining, calculateLaunchNeedTotal, parseMoney, parseNumber } from "@/lib/launch-needs";
import { exportLaunchNeedsXlsx } from "@/lib/launch-needs-export";
import { useStore } from "@/lib/store";
import { ACTION_PRIORITIES, BUDGET_TYPES, LAUNCH_NEED_STATUSES, PAYMENT_OWNERS, type LaunchNeed, type NewLaunchNeedInput } from "@/lib/types";
import { formatDate } from "@/lib/utils";
import { money } from "@/lib/budget";

const emptyNeed: NewLaunchNeedInput = {
  sourceFile: "",
  sourceSheet: "",
  sourceRowNumber: null,
  departmentName: "",
  subdepartmentName: "",
  outletName: "",
  needGroup: "Потребность запуска",
  needCategory: "",
  needItem: "",
  quantity: 1,
  unit: "шт.",
  unitPrice: 0,
  totalAmount: 0,
  periodMonth: "2026-06-01",
  needPeriod: "",
  budgetType: "Бюджет запуска",
  paymentOwner: "Не определено",
  issuedAmount: 0,
  paidAmount: 0,
  remainingNeedAmount: 0,
  status: "Черновик",
  priority: "Средний",
  criticalForOpening: false,
  canBeDeferred: false,
  responsible: "",
  approver: "",
  ownerDecisionRequired: false,
  deliveryDeadline: "",
  productionTime: "",
  deliveryTime: "",
  comment: ""
};

export function LaunchNeedsPage() {
  const { launchNeeds, budgetLines, updateLaunchNeed, createBudgetLineFromLaunchNeed } = useStore();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("Все");
  const [category, setCategory] = useState("Все");
  const [month, setMonth] = useState("Все");
  const [status, setStatus] = useState("Все");
  const [paymentOwner, setPaymentOwner] = useState("Все");
  const [quickFilter, setQuickFilter] = useState("Все");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkPaymentOwner, setBulkPaymentOwner] = useState("Собственник");
  const [bulkBudgetType, setBulkBudgetType] = useState("Бюджет запуска");
  const [bulkMonth, setBulkMonth] = useState("2026-06-01");
  const [bulkStatus, setBulkStatus] = useState("На согласовании");
  const [bulkMessage, setBulkMessage] = useState("");
  const [onlyCritical, setOnlyCritical] = useState(false);
  const [onlyDeferred, setOnlyDeferred] = useState(false);
  const [onlyUndefinedPayment, setOnlyUndefinedPayment] = useState(false);
  const departments = unique(launchNeeds.map((item) => item.departmentName).filter(Boolean) as string[]);
  const categories = unique(launchNeeds.map((item) => item.needCategory).filter(Boolean) as string[]);
  const months = unique(launchNeeds.map((item) => item.periodMonth).filter(Boolean) as string[]);
  const filtered = useMemo(() => {
    return launchNeeds
      .filter((item) => department === "Все" || item.departmentName === department)
      .filter((item) => category === "Все" || item.needCategory === category)
      .filter((item) => month === "Все" || item.periodMonth === month)
      .filter((item) => status === "Все" || item.status === status)
      .filter((item) => paymentOwner === "Все" || item.paymentOwner === paymentOwner)
      .filter((item) => !onlyCritical || item.criticalForOpening)
      .filter((item) => !onlyDeferred || item.canBeDeferred)
      .filter((item) => !onlyUndefinedPayment || item.paymentOwner === "Не определено")
      .filter((item) => quickFilter === "Все" || matchesQuickFilter(item, quickFilter, budgetLines))
      .filter((item) => `${item.needItem} ${item.departmentName} ${item.needCategory} ${item.comment}`.toLowerCase().includes(query.toLowerCase()));
  }, [budgetLines, category, department, launchNeeds, month, onlyCritical, onlyDeferred, onlyUndefinedPayment, paymentOwner, query, quickFilter, status]);
  const kpis = calculateLaunchNeedKpis(launchNeeds);
  const selectedNeeds = filtered.filter((item) => selectedIds.includes(item.id));
  const applyBulk = (patch: Partial<LaunchNeed>) => {
    selectedNeeds.forEach((item) => updateLaunchNeed(item.id, patch));
    setBulkMessage(`Обновлено позиций: ${selectedNeeds.length}.`);
  };
  const createBudgetLinesForSelected = () => {
    selectedNeeds.forEach((item) => createBudgetLineFromLaunchNeed(item.id));
    setBulkMessage(`Бюджетные строки созданы / найдены для позиций: ${selectedNeeds.length}.`);
  };

  return (
    <>
      <PageHeader
        title="Потребность запуска"
        description="Нормализация хаотичных Excel / Google Sheets потребностей в бюджетные строки, cash gap и решения заказчика / собственника."
        actions={
          <>
            <Link href="/launch-needs/import" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted"><Upload aria-hidden="true" />Импорт Excel</Link>
            <Link href="/launch-needs/new" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted"><Plus aria-hidden="true" />Создать позицию</Link>
            <Button data-readonly-safe="true" variant="secondary" onClick={() => void exportLaunchNeedsXlsx(filtered)}><Download aria-hidden="true" />Экспорт XLSX</Button>
          </>
        }
      />
      <LaunchNeedsSectionTabs />
      <NeedKpis kpis={kpis} />
      {bulkMessage ? <Card className="mt-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{bulkMessage}</Card> : null}
      <Card className="mt-4 p-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_repeat(5,170px)]">
          <Field label="Поиск"><input className={inputClass} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Позиция, служба, категория" /></Field>
          <Select label="Служба" value={department} options={["Все", ...departments]} onChange={setDepartment} />
          <Select label="Категория" value={category} options={["Все", ...categories]} onChange={setCategory} />
          <Select label="Месяц" value={month} options={["Все", ...months]} onChange={setMonth} render={(value) => value === "Все" ? value : formatDate(value)} />
          <Select label="Статус" value={status} options={["Все", ...LAUNCH_NEED_STATUSES]} onChange={setStatus} />
          <Select label="Плательщик" value={paymentOwner} options={["Все", ...PAYMENT_OWNERS]} onChange={setPaymentOwner} />
        </div>
        <div className="mt-3 flex flex-wrap gap-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyCritical} onChange={(event) => setOnlyCritical(event.target.checked)} />Критично к открытию</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyDeferred} onChange={(event) => setOnlyDeferred(event.target.checked)} />Можно перенести</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyUndefinedPayment} onChange={(event) => setOnlyUndefinedPayment(event.target.checked)} />Без источника оплаты</label>
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-sm font-semibold">Быстрые фильтры</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {["Все", "Без плательщика", "Без месяца", "Без типа бюджета", "Без статьи бюджета", "Критично к открытию", "Можно перенести", "Не превращено в бюджетную строку"].map((filter) => (
              <Button key={filter} variant={quickFilter === filter ? "primary" : "secondary"} onClick={() => setQuickFilter(filter)}>
                {filter}
              </Button>
            ))}
          </div>
        </div>
      </Card>
      <Card className="mt-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Массовая разметка</h3>
            <p className="mt-1 text-sm text-muted">Выбрано позиций: {selectedNeeds.length}. Массовые действия применяются только к отмеченным строкам.</p>
          </div>
          <Button variant="secondary" disabled={!selectedNeeds.length} onClick={createBudgetLinesForSelected}>
            <Banknote aria-hidden="true" />
            Создать бюджетные строки
          </Button>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-end gap-2">
            <Select label="Плательщик" value={bulkPaymentOwner} options={[...PAYMENT_OWNERS]} onChange={setBulkPaymentOwner} />
            <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ paymentOwner: bulkPaymentOwner })}>Назначить</Button>
          </div>
          <div className="flex items-end gap-2">
            <Select label="Тип бюджета" value={bulkBudgetType} options={[...BUDGET_TYPES]} onChange={setBulkBudgetType} />
            <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ budgetType: bulkBudgetType })}>Назначить</Button>
          </div>
          <div className="flex items-end gap-2">
            <Field label="Месяц"><input className={inputClass} type="date" value={bulkMonth} onChange={(event) => setBulkMonth(event.target.value)} /></Field>
            <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ periodMonth: bulkMonth })}>Назначить</Button>
          </div>
          <div className="flex items-end gap-2">
            <Select label="Статус" value={bulkStatus} options={[...LAUNCH_NEED_STATUSES]} onChange={setBulkStatus} />
            <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ status: bulkStatus as LaunchNeed["status"] })}>Назначить</Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ criticalForOpening: true })}>Отметить критично к открытию</Button>
          <Button variant="secondary" disabled={!selectedNeeds.length} onClick={() => applyBulk({ canBeDeferred: true })}>Отметить можно перенести</Button>
          <Button variant="ghost" disabled={!selectedNeeds.length} onClick={() => setSelectedIds([])}>Снять выбор</Button>
        </div>
      </Card>
      <LaunchNeedsTable
        needs={filtered}
        selectedIds={selectedIds}
        onSelect={(id, checked) => setSelectedIds((current) => checked ? [...new Set([...current, id])] : current.filter((item) => item !== id))}
        onSelectAll={(checked) => setSelectedIds(checked ? filtered.map((item) => item.id) : [])}
      />
    </>
  );
}

export function LaunchNeedNewPage() {
  const router = useRouter();
  const { addLaunchNeed } = useStore();
  return (
    <>
      <PageHeader title="Создать потребность запуска" description="Ручное добавление нормализованной позиции потребности." />
      <LaunchNeedsSectionTabs />
      <LaunchNeedForm initial={emptyNeed} submitLabel="Создать позицию" onSubmit={(input) => {
        const item = addLaunchNeed(input);
        router.push(`/launch-needs/${item.id}`);
      }} />
    </>
  );
}

export function LaunchNeedEditPage({ id }: { id: string }) {
  const router = useRouter();
  const { launchNeeds, updateLaunchNeed } = useStore();
  const item = launchNeeds.find((needItem) => needItem.id === id);
  if (!item) {
    return (
      <>
        <PageHeader title="Редактировать потребность" description="Позиция не найдена." />
        <LaunchNeedsSectionTabs />
      </>
    );
  }

  return (
    <>
      <PageHeader title="Редактировать потребность" description={item.needItem} />
      <LaunchNeedsSectionTabs />
      <LaunchNeedForm initial={item} submitLabel="Сохранить изменения" onSubmit={(input) => {
        updateLaunchNeed(item.id, input);
        router.push(`/launch-needs/${item.id}`);
      }} />
    </>
  );
}

export function LaunchNeedDetailPage({ id }: { id: string }) {
  const {
    launchNeeds,
    updateLaunchNeed,
    createBudgetLineFromLaunchNeed,
    createLaunchItemFromLaunchNeed,
    createMemoFromLaunchNeed,
    createActionFromLaunchNeed,
    addAgendaFromSource
  } = useStore();
  const item = launchNeeds.find((needItem) => needItem.id === id);
  const [message, setMessage] = useState("");

  if (!item) {
    return (
      <>
        <PageHeader title="Потребность запуска" description="Позиция не найдена." />
        <LaunchNeedsSectionTabs />
        <Link href="/launch-needs" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium"><ArrowLeft aria-hidden="true" />Назад</Link>
      </>
    );
  }

  const calculatedTotal = calculateLaunchNeedTotal(item.quantity, item.unitPrice, item.totalAmount);
  const hasAmountMismatch = Math.abs(calculatedTotal - item.totalAmount) > 0.01;

  const run = (label: string, action: () => { id: string } | null) => {
    const result = action();
    setMessage(result ? `${label}: создано / открыто.` : "Не удалось выполнить действие.");
  };

  return (
    <>
      <PageHeader
        title={item.needItem}
        description="Карточка позиции потребности запуска со связями с бюджетом, штабом, записками и поручениями."
        actions={
          <>
            <Link href="/launch-needs" className="inline-flex min-h-9 items-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted"><ArrowLeft aria-hidden="true" />Все потребности</Link>
            <EntityActionsMenu>
              <Link href={`/launch-needs/${item.id}/edit`} className="rounded-md px-3 py-2 text-sm font-medium hover:bg-surface-muted">Редактировать</Link>
              <Button variant="secondary" onClick={() => run("Бюджетная строка", () => createBudgetLineFromLaunchNeed(item.id))}><Banknote aria-hidden="true" />Создать бюджетную строку</Button>
              <Button variant="secondary" onClick={() => run("Вопрос запуска", () => createLaunchItemFromLaunchNeed(item.id))}><CheckCircle2 aria-hidden="true" />Создать вопрос запуска</Button>
              <Button variant="secondary" onClick={() => run("Служебная записка", () => createMemoFromLaunchNeed(item.id))}><FileText aria-hidden="true" />Создать служебную записку</Button>
              <Button variant="secondary" onClick={() => run("Поручение", () => createActionFromLaunchNeed(item.id))}><ListPlus aria-hidden="true" />Создать поручение</Button>
              <Button variant="secondary" onClick={() => { addAgendaFromSource("launch_need", item.id); setMessage("Потребность добавлена в повестку совещания."); }}>Добавить в совещание</Button>
              <ClientActions sourceType="launch_need" sourceId={item.id} />
            </EntityActionsMenu>
          </>
        }
      />
      <LaunchNeedsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="p-4">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            <Info label="Служба" value={item.departmentName || "Не указана"} />
            <Info label="Подслужба" value={item.subdepartmentName || "Не указана"} />
            <Info label="Аутлет" value={item.outletName || "Не указан"} />
            <Info label="Категория" value={item.needCategory || "Не указана"} />
            <Info label="Количество" value={`${item.quantity ?? ""} ${item.unit ?? ""}`.trim() || "Не указано"} />
            <Info label="Цена за единицу" value={money(item.unitPrice ?? 0)} />
            <Info label="Расчётная сумма" value={money(calculatedTotal)} />
            <Info label="Сохранённая сумма" value={money(item.totalAmount)} />
            <Info label="Выдали" value={money(item.issuedAmount)} />
            <Info label="Оплачено" value={money(item.paidAmount)} />
            <Info label="Остаток потребности" value={money(item.remainingNeedAmount)} />
            <Info label="Месяц" value={item.periodMonth ? formatDate(item.periodMonth) : item.needPeriod || "Не указан"} />
            <Info label="Тип бюджета" value={item.budgetType || "Не указан"} />
            <Info label="Плательщик" value={item.paymentOwner || "Не определено"} />
            <Info label="Статус" value={item.status} />
            <Info label="Приоритет" value={item.priority} />
            <Info label="Критично к открытию" value={item.criticalForOpening ? "Да" : "Нет"} />
            <Info label="Можно перенести" value={item.canBeDeferred ? "Да" : "Нет"} />
            <Info label="Ответственный" value={item.responsible || "Не указан"} />
            <Info label="Согласующий" value={item.approver || "Не указан"} />
          </div>
          {hasAmountMismatch ? (
            <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">
              Внимание: расчётная сумма по количеству и цене отличается от сохранённой суммы. При следующем сохранении будет применён расчёт {money(calculatedTotal)}.
            </div>
          ) : null}
          <div className="mt-5 border-t border-border pt-4">
            <h3 className="text-base font-semibold">Комментарий</h3>
            <p className="mt-2 text-sm leading-6 text-muted">{item.comment || "Комментарий не указан."}</p>
          </div>
          <div className="mt-5">
            <ClientStatusBlock item={item} />
          </div>
          <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
            <Button variant="secondary" onClick={() => updateLaunchNeed(item.id, { status: "Оплачено", paidAmount: item.totalAmount, remainingNeedAmount: 0 })}>Отметить как оплачено</Button>
            <Button variant="secondary" onClick={() => updateLaunchNeed(item.id, { periodMonth: nextMonth(item.periodMonth || "2026-06-01") })}>Перенести на другой месяц</Button>
            <Button variant="secondary" onClick={() => updateLaunchNeed(item.id, { status: "Отложено", canBeDeferred: true })}>Отложить после открытия</Button>
            <Button variant="danger" onClick={() => updateLaunchNeed(item.id, { status: "Отклонено", remainingNeedAmount: 0 })}>Исключить из бюджета</Button>
          </div>
        </Card>
        <aside className="content-start">
          <RelatedRecordsPanel
            sourceType="launch_need"
            sourceId={item.id}
            emptyActions={
              <>
                <Button variant="secondary" onClick={() => run("Бюджетная строка", () => createBudgetLineFromLaunchNeed(item.id))}>Создать бюджетную строку</Button>
                <Button variant="secondary" onClick={() => run("Вопрос запуска", () => createLaunchItemFromLaunchNeed(item.id))}>Создать вопрос запуска</Button>
              </>
            }
          />
        </aside>
      </div>
    </>
  );
}

export function LaunchNeedsImportPage() {
  const { launchNeeds, importLaunchNeeds, updateLaunchNeed } = useStore();
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [sheetName, setSheetName] = useState("Первый лист");
  const [sourceFile, setSourceFile] = useState("");
  const [mode, setMode] = useState<"simple" | "manual">("manual");
  const [duplicateMode, setDuplicateMode] = useState<"skip" | "all" | "update">("skip");
  const [mapping, setMapping] = useState<Record<keyof NewLaunchNeedInput, string>>({} as Record<keyof NewLaunchNeedInput, string>);
  const [message, setMessage] = useState("");
  const activeMapping = useMemo(() => mode === "simple" ? autoMapping(headers) : mapping, [headers, mapping, mode]);
  const previewRows = useMemo(
    () => buildImportPreview(rows, activeMapping, sourceFile, sheetName, launchNeeds),
    [activeMapping, launchNeeds, rows, sheetName, sourceFile]
  );
  const importableRows = previewRows.filter((row) => row.status !== "error" && (duplicateMode !== "skip" || !row.duplicateId));
  const skippedCount = previewRows.filter((row) => row.status === "error" || (duplicateMode === "skip" && row.duplicateId)).length;
  const errorCount = previewRows.filter((row) => row.status === "error").length;

  const readFile = async (file: File) => {
    const XLSX = await import("xlsx");
    const workbook = XLSX.read(await file.arrayBuffer());
    const sheetName = workbook.SheetNames[0];
    const data = XLSX.utils.sheet_to_json<Record<string, unknown>>(workbook.Sheets[sheetName], { defval: "" });
    const nextHeaders = Object.keys(data[0] ?? {});
    setSourceFile(file.name);
    setSheetName(sheetName);
    setHeaders(nextHeaders);
    setRows(data);
    setMapping(autoMapping(nextHeaders));
    setMessage(`Загружен лист “${sheetName}”, строк для предпросмотра: ${data.length}.`);
  };

  const importRows = () => {
    if (duplicateMode === "update") {
      previewRows.filter((row) => row.duplicateId && row.status !== "error").forEach((row) => {
        updateLaunchNeed(row.duplicateId!, row.input);
      });
    }
    const created = importLaunchNeeds(importableRows.filter((row) => duplicateMode !== "update" || !row.duplicateId).map((row) => row.input));
    const updated = duplicateMode === "update" ? previewRows.filter((row) => row.duplicateId && row.status !== "error").length : 0;
    setMessage(`Импортировано позиций: ${created.length}. Обновлено дублей: ${updated}. Пропущено: ${skippedCount}.`);
  };

  return (
    <>
      <PageHeader
        title="Импорт потребности запуска"
        description="MVP-импорт первого листа Excel с ручным сопоставлением колонок."
        actions={
          <>
            <Link href="/launch-needs/new" className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">Создать вручную</Link>
            <Link href="/launch-needs" className="inline-flex min-h-9 items-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">К списку</Link>
          </>
        }
      />
      <LaunchNeedsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-4 p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Field label="Excel-файл"><input className={inputClass} type="file" accept=".xlsx,.xls,.csv" onChange={(event) => event.target.files?.[0] ? void readFile(event.target.files[0]) : undefined} /></Field>
          <Select label="Режим импорта" value={mode} options={["manual", "simple"]} onChange={(value) => setMode(value as "simple" | "manual")} render={(value) => value === "manual" ? "Ручная разметка колонок" : "Простой импорт табличных строк"} />
          <Select label="Дубли" value={duplicateMode} options={["skip", "all", "update"]} onChange={(value) => setDuplicateMode(value as typeof duplicateMode)} render={(value) => value === "skip" ? "Пропустить дубли" : value === "all" ? "Импортировать всё" : "Обновить существующие"} />
        </div>
      </Card>
      <Card className="mb-4 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Очистка данных перед импортом</h3>
            <p className="mt-1 text-sm text-muted">Пустые строки, строки без позиции и строки-итоги не попадут в импорт. Службы и месяцы нормализуются автоматически.</p>
          </div>
          <Button disabled={!importableRows.length} onClick={importRows}><Upload aria-hidden="true" />Импортировать очищенные строки</Button>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            ["Всего прочитано", rows.length],
            ["Будет импортировано", importableRows.length],
            ["Пропущено", skippedCount],
            ["С ошибками", errorCount]
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-border p-3">
              <p className="text-xs text-muted">{label}</p>
              <p className="mt-1 text-xl font-semibold">{value}</p>
            </div>
          ))}
        </div>
        {previewRows.some((row) => row.duplicateId) ? (
          <p className="mt-3 text-sm font-medium text-[#92400e]">Найдены возможные дубли по службе, позиции, месяцу и сумме. По умолчанию они будут пропущены.</p>
        ) : null}
      </Card>
      {mode === "manual" && headers.length ? (
        <Card className="mb-4 p-4">
          <h3 className="text-lg font-semibold">Сопоставление колонок</h3>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            {mappingFields.map((field) => (
              <Field key={field.key} label={field.label}>
                <select className={inputClass} value={mapping[field.key] ?? ""} onChange={(event) => setMapping({ ...mapping, [field.key]: event.target.value })}>
                  <option value="">Не импортировать</option>
                  {headers.map((header) => <option key={header} value={header}>{header}</option>)}
                </select>
              </Field>
            ))}
          </div>
        </Card>
      ) : null}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1180px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-3 py-3">Статус</th>
                <th className="px-3 py-3">Причина</th>
                <th className="px-3 py-3">Служба</th>
                <th className="px-3 py-3">Позиция</th>
                <th className="px-3 py-3">Месяц</th>
                <th className="px-3 py-3">Сумма</th>
                <th className="px-3 py-3">Оплачено</th>
                <th className="px-3 py-3">Остаток</th>
                <th className="px-3 py-3">Комментарий</th>
              </tr>
            </thead>
            <tbody>
              {previewRows.slice(0, 80).map((row) => (
                <tr key={row.rowNumber} className={`border-t border-border ${row.status === "ready" ? "bg-emerald-50/45" : row.status === "warning" ? "bg-amber-50/60" : "bg-red-50/60"}`}>
                  <td className="px-3 py-3"><Badge tone={row.status === "ready" ? "success" : row.status === "warning" ? "warning" : "critical"}>{row.status === "ready" ? "готово" : row.status === "warning" ? "проверить" : "не импортируется"}</Badge></td>
                  <td className="px-3 py-3 text-xs text-muted">{row.reasons.join("; ") || "Готова к импорту"}</td>
                  <td className="px-3 py-3">{row.input.departmentName || "—"}</td>
                  <td className="px-3 py-3 font-medium">{row.input.needItem}</td>
                  <td className="px-3 py-3">{row.input.periodMonth ? formatDate(row.input.periodMonth) : "—"}</td>
                  <td className="px-3 py-3">{money(row.input.totalAmount)}</td>
                  <td className="px-3 py-3">{money(row.input.paidAmount)}</td>
                  <td className="px-3 py-3">{money(row.input.remainingNeedAmount)}</td>
                  <td className="px-3 py-3">{row.input.comment || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

function LaunchNeedForm({ initial, submitLabel, onSubmit }: { initial: NewLaunchNeedInput; submitLabel: string; onSubmit: (input: NewLaunchNeedInput) => void }) {
  const [form, setForm] = useState<NewLaunchNeedInput>(() => normalizeNeedForm(initial));
  const calculatedTotal = calculateLaunchNeedTotal(form.quantity, form.unitPrice, form.totalAmount);
  const hasAmountMismatch = parseNumber(form.quantity) > 0 && parseMoney(form.unitPrice) > 0 && Math.abs(calculatedTotal - parseMoney(form.totalAmount)) > 0.01;
  const setAmount = (patch: Partial<NewLaunchNeedInput>) => {
    const next = { ...form, ...patch };
    const quantity = parseNumber(next.quantity);
    const unitPrice = parseMoney(next.unitPrice);
    const paidAmount = parseMoney(next.paidAmount);
    const issuedAmount = parseMoney(next.issuedAmount);
    const totalAmount = "totalAmount" in patch
      ? parseMoney(patch.totalAmount)
      : calculateLaunchNeedTotal(quantity, unitPrice, next.totalAmount);
    setForm({
      ...next,
      quantity,
      unitPrice,
      issuedAmount,
      paidAmount,
      totalAmount,
      remainingNeedAmount: calculateLaunchNeedRemaining(totalAmount, paidAmount)
    });
  };

  return (
    <Card className="p-4">
      {hasAmountMismatch ? (
        <div className="mb-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">
          Сохранённая сумма отличается от расчёта: {money(parseMoney(form.totalAmount))} вместо {money(calculatedTotal)}. При сохранении будет применён расчёт по количеству и цене.
        </div>
      ) : null}
      <form className="grid gap-3 lg:grid-cols-3" onSubmit={(event) => { event.preventDefault(); onSubmit(normalizeNeedForm(form)); }}>
        <Field label="Служба"><input className={inputClass} value={form.departmentName ?? ""} onChange={(event) => setForm({ ...form, departmentName: event.target.value })} /></Field>
        <Field label="Подслужба"><input className={inputClass} value={form.subdepartmentName ?? ""} onChange={(event) => setForm({ ...form, subdepartmentName: event.target.value })} /></Field>
        <Field label="Аутлет"><input className={inputClass} value={form.outletName ?? ""} onChange={(event) => setForm({ ...form, outletName: event.target.value })} /></Field>
        <Field label="Группа"><input className={inputClass} value={form.needGroup ?? ""} onChange={(event) => setForm({ ...form, needGroup: event.target.value })} /></Field>
        <Field label="Категория"><input className={inputClass} value={form.needCategory ?? ""} onChange={(event) => setForm({ ...form, needCategory: event.target.value })} /></Field>
        <Field label="Позиция"><input className={inputClass} value={form.needItem} onChange={(event) => setForm({ ...form, needItem: event.target.value })} required /></Field>
        <NumberField label="Количество" value={form.quantity ?? 0} onChange={(value) => setAmount({ quantity: value })} />
        <Field label="Ед."><input className={inputClass} value={form.unit ?? ""} onChange={(event) => setForm({ ...form, unit: event.target.value })} /></Field>
        <NumberField label="Цена за ед." value={form.unitPrice ?? 0} onChange={(value) => setAmount({ unitPrice: value })} />
        <NumberField label="Сумма" value={form.totalAmount} onChange={(value) => setAmount({ totalAmount: value })} />
        <NumberField label="Выдали" value={form.issuedAmount} onChange={(value) => setAmount({ issuedAmount: value, remainingNeedAmount: 0 })} />
        <NumberField label="Оплачено" value={form.paidAmount} onChange={(value) => setAmount({ paidAmount: value, remainingNeedAmount: 0 })} />
        <NumberField label="Остаток" value={form.remainingNeedAmount} onChange={(value) => setForm({ ...form, remainingNeedAmount: parseMoney(value) })} />
        <Field label="Месяц"><input className={inputClass} type="date" value={form.periodMonth ?? ""} onChange={(event) => setForm({ ...form, periodMonth: event.target.value })} /></Field>
        <Field label="Период текстом"><input className={inputClass} value={form.needPeriod ?? ""} onChange={(event) => setForm({ ...form, needPeriod: event.target.value })} /></Field>
        <Select label="Тип бюджета" value={form.budgetType ?? "Бюджет запуска"} options={[...BUDGET_TYPES]} onChange={(value) => setForm({ ...form, budgetType: value })} />
        <Select label="Плательщик" value={form.paymentOwner ?? "Не определено"} options={[...PAYMENT_OWNERS]} onChange={(value) => setForm({ ...form, paymentOwner: value })} />
        <Select label="Статус" value={form.status} options={[...LAUNCH_NEED_STATUSES]} onChange={(value) => setForm({ ...form, status: value as LaunchNeed["status"] })} />
        <Select label="Приоритет" value={form.priority} options={[...ACTION_PRIORITIES]} onChange={(value) => setForm({ ...form, priority: value as LaunchNeed["priority"] })} />
        <Field label="Ответственный"><input className={inputClass} value={form.responsible ?? ""} onChange={(event) => setForm({ ...form, responsible: event.target.value })} /></Field>
        <Field label="Согласующий"><input className={inputClass} value={form.approver ?? ""} onChange={(event) => setForm({ ...form, approver: event.target.value })} /></Field>
        <Field label="Срок поставки"><input className={inputClass} type="date" value={form.deliveryDeadline ?? ""} onChange={(event) => setForm({ ...form, deliveryDeadline: event.target.value })} /></Field>
        <Field label="Срок производства"><input className={inputClass} value={form.productionTime ?? ""} onChange={(event) => setForm({ ...form, productionTime: event.target.value })} /></Field>
        <Field label="Срок доставки"><input className={inputClass} value={form.deliveryTime ?? ""} onChange={(event) => setForm({ ...form, deliveryTime: event.target.value })} /></Field>
        <div className="flex flex-wrap gap-4 pt-7 lg:col-span-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.criticalForOpening} onChange={(event) => setForm({ ...form, criticalForOpening: event.target.checked })} />Критично к открытию</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.canBeDeferred} onChange={(event) => setForm({ ...form, canBeDeferred: event.target.checked })} />Можно перенести</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.ownerDecisionRequired} onChange={(event) => setForm({ ...form, ownerDecisionRequired: event.target.checked })} />Нужно решение заказчика / собственника</label>
        </div>
        <div className="lg:col-span-3"><Field label="Комментарий"><textarea className={textareaClass} value={form.comment ?? ""} onChange={(event) => setForm({ ...form, comment: event.target.value })} /></Field></div>
        <div className="flex justify-end lg:col-span-3"><Button type="submit"><Save aria-hidden="true" />{submitLabel}</Button></div>
      </form>
    </Card>
  );
}

function LaunchNeedsTable({
  needs,
  selectedIds,
  onSelect,
  onSelectAll
}: {
  needs: LaunchNeed[];
  selectedIds: string[];
  onSelect: (id: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
}) {
  const allSelected = needs.length > 0 && needs.every((item) => selectedIds.includes(item.id));
  return (
    <Card className="mt-4 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1260px] text-left text-sm">
          <thead className="bg-surface-muted text-xs uppercase text-muted">
            <tr>
              <th className="px-3 py-3">
                <input type="checkbox" checked={allSelected} onChange={(event) => onSelectAll(event.target.checked)} aria-label="Выбрать все позиции" />
              </th>
              {["Служба", "Категория", "Позиция", "Месяц", "Сумма", "Оплачено", "Остаток", "Плательщик", "Статус", "Приоритет", "Флаги"].map((head) => <th key={head} className="px-3 py-3">{head}</th>)}
            </tr>
          </thead>
          <tbody>
            {needs.map((item) => (
              <tr key={item.id} className="border-t border-border align-top">
                <td className="px-3 py-3">
                  <input type="checkbox" checked={selectedIds.includes(item.id)} onChange={(event) => onSelect(item.id, event.target.checked)} aria-label={`Выбрать ${item.needItem}`} />
                </td>
                <td className="px-3 py-3">{item.departmentName || "Не указана"}</td>
                <td className="px-3 py-3">{item.needCategory || "—"}</td>
                <td className="px-3 py-3"><Link href={`/launch-needs/${item.id}`} className="font-medium text-primary">{item.needItem}</Link>{item.comment ? <p className="mt-1 line-clamp-2 text-xs text-muted">{item.comment}</p> : null}</td>
                <td className="px-3 py-3">{item.periodMonth ? formatDate(item.periodMonth) : item.needPeriod || "—"}</td>
                <td className="px-3 py-3">{money(item.totalAmount)}</td>
                <td className="px-3 py-3">{money(item.paidAmount)}</td>
                <td className="px-3 py-3 font-semibold">{money(item.remainingNeedAmount)}</td>
                <td className="px-3 py-3"><Badge tone={item.paymentOwner === "Не определено" ? "warning" : "neutral"}>{item.paymentOwner || "Не определено"}</Badge></td>
                <td className="px-3 py-3"><Badge tone={item.status === "Утверждено" || item.status === "Оплачено" || item.status === "Получено" ? "success" : item.status === "Отклонено" ? "danger" : "warning"}>{item.status}</Badge></td>
                <td className="px-3 py-3"><Badge tone={item.priority === "Критический" ? "critical" : item.priority === "Высокий" ? "danger" : "neutral"}>{item.priority}</Badge></td>
                <td className="px-3 py-3"><div className="flex flex-wrap gap-1">{item.criticalForOpening ? <Badge tone="critical">к открытию</Badge> : null}{item.canBeDeferred ? <Badge>перенос</Badge> : null}{item.ownerDecisionRequired ? <Badge tone="warning">решение</Badge> : null}</div></td>
              </tr>
            ))}
            {!needs.length ? (
              <tr>
                <td colSpan={12} className="p-4">
                  <EmptyState
                    title="Потребность запуска пуста"
                    description="Импортируйте XLSX или создайте первую позицию, чтобы сформировать бюджет запуска и cash gap."
                    action={<Link href="/launch-needs/import" className="inline-flex min-h-9 items-center rounded-md bg-[#163126] px-3 py-2 text-sm font-semibold text-white">Импортировать XLSX</Link>}
                  />
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function NeedKpis({ kpis }: { kpis: ReturnType<typeof calculateLaunchNeedKpis> }) {
  const items = [
    ["Общая потребность", money(kpis.totalNeed)],
    ["Оплачено", money(kpis.paid)],
    ["Остаток потребности", money(kpis.remaining)],
    ["Критично к открытию", kpis.critical],
    ["Можно перенести", kpis.deferred],
    ["Без источника оплаты", kpis.undefinedPayment],
    ["На согласовании", kpis.pending],
    ["Потребность текущего месяца", money(kpis.currentMonthNeed)]
  ];
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{items.map(([label, value]) => <Card key={label} className="p-3"><p className="text-xs text-muted">{label}</p><p className="mt-1 break-words text-xl font-semibold">{value}</p></Card>)}</div>;
}

function Select({ label, value, options, onChange, render }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void; render?: (value: string) => string }) {
  return <Field label={label}><select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option} value={option}>{render ? render(option) : option}</option>)}</select></Field>;
}

function normalizeNeedForm(input: NewLaunchNeedInput): NewLaunchNeedInput {
  const quantity = parseNumber(input.quantity);
  const unitPrice = parseMoney(input.unitPrice);
  const totalAmount = calculateLaunchNeedTotal(quantity, unitPrice, input.totalAmount);
  const paidAmount = parseMoney(input.paidAmount);
  const issuedAmount = parseMoney(input.issuedAmount);
  return {
    ...input,
    quantity,
    unitPrice,
    issuedAmount,
    paidAmount,
    totalAmount,
    remainingNeedAmount: calculateLaunchNeedRemaining(totalAmount, paidAmount)
  };
}

function NumberField({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  return <Field label={label}><input className={inputClass} inputMode="decimal" value={value} onChange={(event) => onChange(parseMoney(event.target.value))} /></Field>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 text-sm leading-5">{value}</dd></div>;
}

function Linked({ title, href, text }: { title: string; href: string; text?: string }) {
  return (
    <div className="rounded-md border border-border p-3">
      <h4 className="text-sm font-semibold">{title}</h4>
      {href && text ? (
        <Link href={href} className="mt-2 block text-sm font-medium text-primary hover:underline">{text}</Link>
      ) : (
        <p className="mt-2 text-sm text-muted">Связь пока не создана.</p>
      )}
    </div>
  );
}

function unique(values: string[]) {
  return [...new Set(values)].toSorted((a, b) => a.localeCompare(b, "ru"));
}

function matchesQuickFilter(item: LaunchNeed, filter: string, budgetLines: Array<{ sourceType?: string | null; sourceId?: string | null; budgetAccountId?: string | null }>) {
  const linkedLine = budgetLines.find((line) => line.sourceType === "launch_need" && line.sourceId === item.id);
  if (filter === "Без плательщика") return !item.paymentOwner || item.paymentOwner === "Не определено";
  if (filter === "Без месяца") return !item.periodMonth;
  if (filter === "Без типа бюджета") return !item.budgetType;
  if (filter === "Без статьи бюджета") return !linkedLine || !linkedLine.budgetAccountId;
  if (filter === "Критично к открытию") return item.criticalForOpening;
  if (filter === "Можно перенести") return item.canBeDeferred;
  if (filter === "Не превращено в бюджетную строку") return !linkedLine && !item.linkedBudgetLineId;
  return true;
}

function nextMonth(value: string) {
  const date = new Date(value);
  date.setMonth(date.getMonth() + 1);
  return date.toISOString().slice(0, 10).replace(/\d\d$/, "01");
}

const mappingFields: Array<{ key: keyof NewLaunchNeedInput; label: string }> = [
  { key: "departmentName", label: "Служба" },
  { key: "subdepartmentName", label: "Подслужба" },
  { key: "needItem", label: "Позиция" },
  { key: "quantity", label: "Количество" },
  { key: "unitPrice", label: "Цена" },
  { key: "totalAmount", label: "Сумма" },
  { key: "periodMonth", label: "Месяц" },
  { key: "issuedAmount", label: "Выдали" },
  { key: "paidAmount", label: "Оплачено" },
  { key: "remainingNeedAmount", label: "Остаток" },
  { key: "comment", label: "Комментарий" }
];

function autoMapping(headers: string[]) {
  const find = (...needles: string[]) => headers.find((header) => needles.some((needle) => header.toLowerCase().includes(needle.toLowerCase()))) ?? "";
  return {
    departmentName: find("служ", "департамент"),
    subdepartmentName: find("подслуж", "направление"),
    needItem: find("пози", "наимен", "товар", "потреб"),
    quantity: find("кол"),
    unitPrice: find("цена"),
    totalAmount: find("сумма", "итого", "потребность"),
    periodMonth: find("месяц", "период"),
    issuedAmount: find("выдали", "выдано"),
    paidAmount: find("оплач"),
    remainingNeedAmount: find("остат", "осталось"),
    comment: find("коммент", "примеч")
  } as Record<keyof NewLaunchNeedInput, string>;
}

type ImportPreviewRow = {
  rowNumber: number;
  input: NewLaunchNeedInput;
  status: "ready" | "warning" | "error";
  reasons: string[];
  duplicateId?: string;
};

function buildImportPreview(
  rows: Record<string, unknown>[],
  mapping: Record<keyof NewLaunchNeedInput, string>,
  sourceFile: string,
  sourceSheet: string,
  existingNeeds: LaunchNeed[]
): ImportPreviewRow[] {
  const existingKeys = new Map(existingNeeds.map((item) => [duplicateKey(item), item.id]));

  return rows.map((row, index) => {
    const rowNumber = index + 2;
    const input = rowToNeed(row, mapping, sourceFile, sourceSheet, rowNumber);
    const reasons: string[] = [];
    let status: ImportPreviewRow["status"] = "ready";
    const duplicateId = existingKeys.get(duplicateKey(input));

    if (isEmptyRow(row)) {
      reasons.push("полностью пустая строка");
      status = "error";
    }
    if (!input.needItem.trim()) {
      reasons.push("нет позиции");
      status = "error";
    }
    if (isSummaryRow(input.needItem)) {
      reasons.push("строка-итог");
      status = "error";
    }
    if (!input.departmentName) {
      reasons.push("не указана служба");
      status = status === "error" ? status : "warning";
    }
    if (!input.periodMonth) {
      reasons.push("не указан месяц");
      status = status === "error" ? status : "warning";
    }
    if (!input.budgetType) {
      reasons.push("не указан тип бюджета");
      status = status === "error" ? status : "warning";
    }
    if (!input.paymentOwner || input.paymentOwner === "Не определено") {
      reasons.push("не определён плательщик");
      status = status === "error" ? status : "warning";
    }
    if (duplicateId) {
      reasons.push("возможный дубль");
      status = status === "ready" ? "warning" : status;
    }

    return { rowNumber, input, status, reasons, duplicateId };
  });
}

function rowToNeed(row: Record<string, unknown>, mapping: Record<keyof NewLaunchNeedInput, string>, sourceFile: string, sourceSheet: string, rowNumber: number): NewLaunchNeedInput {
  const value = (key: keyof NewLaunchNeedInput) => mapping[key] ? row[mapping[key]] : "";
  const quantity = parseNumber(value("quantity")) || 1;
  const unitPrice = parseMoney(value("unitPrice"));
  const totalAmount = calculateLaunchNeedTotal(quantity, unitPrice, value("totalAmount"));
  const issuedAmount = parseMoney(value("issuedAmount"));
  const paidAmount = parseMoney(value("paidAmount"));
  return {
    ...emptyNeed,
    sourceFile,
    sourceSheet,
    sourceRowNumber: rowNumber,
    departmentName: normalizeDepartment(str(value("departmentName")) || str(value("needCategory")) || str(value("needItem"))),
    subdepartmentName: str(value("subdepartmentName")),
    needItem: str(value("needItem")) || "Позиция без названия",
    quantity,
    unitPrice,
    totalAmount,
    periodMonth: normalizeMonth(value("periodMonth")),
    needPeriod: str(value("periodMonth")),
    issuedAmount,
    paidAmount,
    remainingNeedAmount: calculateLaunchNeedRemaining(totalAmount, paidAmount),
    comment: str(value("comment"))
  };
}

function isEmptyRow(row: Record<string, unknown>) {
  return Object.values(row).every((value) => !str(value));
}

function isSummaryRow(value: string) {
  return /^(итого|всего|сумма|общий итог)$/i.test(value.trim()) || /(итого|общий итог)/i.test(value);
}

function duplicateKey(item: Pick<LaunchNeed, "departmentName" | "needItem" | "periodMonth" | "totalAmount"> | NewLaunchNeedInput) {
  return [
    "demo-sudak",
    String(item.departmentName || "").trim().toLowerCase(),
    String(item.needItem || "").trim().toLowerCase(),
    item.periodMonth || "",
    Math.round(Number(item.totalAmount || 0))
  ].join("::");
}

const departmentSynonyms: Array<{ name: string; patterns: RegExp[] }> = [
  { name: "Служба уборки номерного фонда", patterns: [/сгх/i, /служба гостиничного хозяйства/i, /housekeeping/i, /\bhk\b/i] },
  { name: "Служба приёма и размещения", patterns: [/спир/i, /спи[иі]р/i, /ресепшн/i, /front office/i, /\bfo\b/i] },
  { name: "Маркетинг и продажи", patterns: [/опим/i, /маркетинг/i, /продаж/i] },
  { name: "IT и кассовые системы", patterns: [/^ит$/i, /\bit\b/i, /техника/i, /касс/i] },
  { name: "Ресторан и кухня", patterns: [/f&b/i, /ресторан/i, /бар/i, /кухн/i] },
  { name: "SPA / Медицинский кабинет", patterns: [/spa/i, /спа/i, /медкабинет/i, /медицин/i] },
  { name: "Пляж и бассейны", patterns: [/пляж/i, /бассейн/i] }
];

function normalizeDepartment(value: string) {
  const raw = value.trim();
  if (!raw) return "";
  return departmentSynonyms.find((item) => item.patterns.some((pattern) => pattern.test(raw)))?.name || raw;
}

function str(value: unknown) {
  return String(value ?? "").trim();
}

function normalizeMonth(value: unknown) {
  const raw = str(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) return raw.slice(0, 7) + "-01";
  if (/^\d{2}\.\d{2}\.\d{4}$/.test(raw)) {
    const [day, month, year] = raw.split(".");
    return `${year}-${month}-01`;
  }
  if (/^\d{2}\.\d{4}$/.test(raw)) {
    const [month, year] = raw.split(".");
    return `${year}-${month}-01`;
  }
  const normalized = raw.toLowerCase().replace(/[.,]/g, "").trim();
  const monthByName: Record<string, string> = {
    март: "03",
    марта: "03",
    апрель: "04",
    апреля: "04",
    май: "05",
    мая: "05",
    июнь: "06",
    июня: "06",
    июль: "07",
    июля: "07",
    август: "08",
    августа: "08",
    сентябрь: "09",
    сентября: "09",
    октябрь: "10",
    октября: "10",
    ноябрь: "11",
    ноября: "11",
    декабрь: "12",
    декабря: "12"
  };
  const matchedMonth = Object.entries(monthByName).find(([name]) => normalized.includes(name));
  const matchedYear = normalized.match(/20\d{2}/)?.[0] ?? "2026";
  return matchedMonth ? `${matchedYear}-${matchedMonth[1]}-01` : "";
}
