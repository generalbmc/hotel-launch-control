"use client";

import Link from "next/link";
import { CheckSquare, FileText, ListChecks } from "lucide-react";
import { useMemo, useState } from "react";
import { EntityCard } from "@/components/entity-list";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card } from "@/components/ui";
import {
  getDepartmentWeakZones,
  matchesDepartmentEntity,
  riskLevelByDepartmentStatus,
  toDepartmentReadinessView,
  type DepartmentReadinessView,
  type DepartmentStatus
} from "@/lib/departments";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { LaunchEntity, NewEntityInput } from "@/lib/types";
import { percent } from "@/lib/utils";

export function DepartmentsPageContent({ selectedDepartment = "" }: { selectedDepartment?: string }) {
  const { departments, entities, addEntity, createMemoFromEntityInput } = useStore();
  const [message, setMessage] = useState("");
  const rows = useMemo(() => departments.map(toDepartmentReadinessView), [departments]);
  const relatedEntitiesByDepartment = useMemo(
    () =>
      new Map(
        rows.map((row) => [
          row.name,
          entities.filter((entity) => matchesDepartmentEntity(entity, row.name))
        ])
      ),
    [entities, rows]
  );
  const selectedEntities = selectedDepartment
    ? entities.filter((entity) => matchesDepartmentEntity(entity, selectedDepartment))
    : [];
  const stats = {
    total: rows.length,
    ready: rows.filter((item) => item.departmentStatus === "Готово").length,
    risk: rows.filter((item) => item.departmentStatus === "Под риском").length,
    notReady: rows.filter((item) => item.departmentStatus === "Не готово").length,
    critical: rows.filter((item) => item.departmentStatus === "Критическая неготовность").length,
    average: rows.reduce((sum, item) => sum + item.finalReadiness, 0) / Math.max(rows.length, 1)
  };

  const createLaunchIssue = (row: DepartmentReadinessView) => {
    const input = buildDepartmentIssueInput(row);
    const existing = entities.find((item) => item.type === "department" && item.title === input.title);
    if (existing) {
      setMessage(`Вопрос уже есть: ${input.title}`);
      return;
    }

    addEntity(input);
    setMessage(`Создан вопрос запуска: ${input.title}`);
  };

  const createDepartmentMemo = (row: DepartmentReadinessView) => {
    const result = createMemoFromEntityInput(buildDepartmentIssueInput(row));
    setMessage(
      result.reusedMemo
        ? `Служебная записка уже есть: ${result.memo.memoNumber}`
        : `Создана служебная записка ${result.memo.memoNumber}: ${result.memo.title}`
    );
  };

  return (
    <>
      <PageHeader
        title="Готовность служб"
        description="Операционная готовность служб по людям, стандартам, оборудованию, договорам, обучению и документам."
      />

      <div className="mb-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Metric label="Всего служб" value={stats.total} />
        <Metric label="Готово" value={stats.ready} tone="success" />
        <Metric label="Под риском" value={stats.risk} tone="warning" />
        <Metric label="Не готово" value={stats.notReady} tone="danger" />
        <Metric label="Средняя готовность" value={percent(stats.average)} tone={stats.average >= 80 ? "success" : stats.average >= 60 ? "warning" : "danger"} />
        <Metric label="Критические службы" value={stats.critical} tone={stats.critical ? "danger" : "success"} />
      </div>

      {message ? (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-success">
          {message}
        </div>
      ) : null}

      <div className="hidden overflow-hidden rounded-md border border-border bg-surface lg:block">
        <div className="grid grid-cols-[minmax(220px,1.45fr)_repeat(6,76px)_100px_128px_210px] gap-3 border-b border-border bg-surface-muted px-4 py-3 text-xs font-semibold uppercase text-muted">
          <div>Служба</div>
          <div>Люди</div>
          <div>Станд.</div>
          <div>Оборуд.</div>
          <div>Догов.</div>
          <div>Обуч.</div>
          <div>Докум.</div>
          <div>Итог</div>
          <div>Статус</div>
          <div>Действия</div>
        </div>

        {rows.map((row) => {
          const relatedEntities = relatedEntitiesByDepartment.get(row.name) ?? [];
          const rowStats = getDepartmentIssueStats(relatedEntities);
          const memoEnabled = row.departmentStatus === "Не готово" || row.departmentStatus === "Критическая неготовность";
          return (
            <div key={row.id} className="grid min-h-[84px] grid-cols-[minmax(220px,1.45fr)_repeat(6,76px)_100px_128px_210px] items-center gap-3 border-b border-border px-4 py-3 last:border-b-0">
              <div className="min-w-0">
                <p className="truncate font-medium">{row.name}</p>
                <p className="mt-1 truncate text-xs text-muted">Ответственный: {row.owner}</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Badge className="px-2 py-0.5">вопросов: {rowStats.total}</Badge>
                  <Badge className="px-2 py-0.5" tone={rowStats.critical ? "danger" : "neutral"}>крит.: {rowStats.critical}</Badge>
                  <Badge className="px-2 py-0.5" tone={rowStats.overdue ? "danger" : "neutral"}>проср.: {rowStats.overdue}</Badge>
                  <Badge className="px-2 py-0.5" tone={rowStats.owner ? "warning" : "neutral"}>собств.: {rowStats.owner}</Badge>
                </div>
                <WeakZones row={row} compact />
              </div>
              <ReadinessCell value={row.people} />
              <ReadinessCell value={row.standards} />
              <ReadinessCell value={row.equipment} />
              <ReadinessCell value={row.contracts} />
              <ReadinessCell value={row.training} />
              <ReadinessCell value={row.documents} />
              <Badge tone={readinessTone(row.finalReadiness)}>{percent(row.finalReadiness)}</Badge>
              <Badge tone={departmentStatusTone(row.departmentStatus)}>{row.departmentStatus}</Badge>
              <div className="flex flex-wrap justify-end gap-1.5">
                <Button className="min-h-8 px-2 py-1 text-xs" variant="secondary" title="Создать вопрос запуска" onClick={() => createLaunchIssue(row)}>
                  <CheckSquare aria-hidden="true" />
                  Вопрос
                </Button>
                <Link href={`/departments?department=${encodeURIComponent(row.name)}`} className="inline-flex min-h-8 items-center justify-center gap-1.5 rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium hover:bg-surface-muted">
                  <ListChecks aria-hidden="true" />
                  Открыть
                </Link>
                <Button className="min-h-8 px-2 py-1 text-xs" variant="secondary" title="Создать служебную записку по службе" onClick={() => createDepartmentMemo(row)} disabled={!memoEnabled}>
                  <FileText aria-hidden="true" />
                  Записка
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-3 lg:hidden">
        {rows.map((row) => {
          const relatedEntities = relatedEntitiesByDepartment.get(row.name) ?? [];
          const rowStats = getDepartmentIssueStats(relatedEntities);
          const memoEnabled = row.departmentStatus === "Не готово" || row.departmentStatus === "Критическая неготовность";
          return (
            <Card key={row.id} className="p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="font-semibold">{row.name}</h3>
                  <p className="mt-1 text-sm text-muted">Ответственный: {row.owner}</p>
                </div>
                <Badge tone={departmentStatusTone(row.departmentStatus)}>{row.departmentStatus}</Badge>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                <MobileReadiness label="Люди" value={row.people} />
                <MobileReadiness label="Станд." value={row.standards} />
                <MobileReadiness label="Оборуд." value={row.equipment} />
                <MobileReadiness label="Догов." value={row.contracts} />
                <MobileReadiness label="Обуч." value={row.training} />
                <MobileReadiness label="Докум." value={row.documents} />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge tone={readinessTone(row.finalReadiness)}>Итог {percent(row.finalReadiness)}</Badge>
                <Badge>вопросов: {rowStats.total}</Badge>
                <Badge tone={rowStats.critical ? "danger" : "neutral"}>критических: {rowStats.critical}</Badge>
                <Badge tone={rowStats.owner ? "warning" : "neutral"}>ожидает заказчика: {rowStats.owner}</Badge>
              </div>
              <WeakZones row={row} />
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                <Button variant="secondary" onClick={() => createLaunchIssue(row)}><CheckSquare aria-hidden="true" />Вопрос запуска</Button>
                <Link href={`/departments?department=${encodeURIComponent(row.name)}`} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium hover:bg-surface-muted">
                  <ListChecks aria-hidden="true" />
                  Вопросы службы
                </Link>
                <Button variant="secondary" onClick={() => createDepartmentMemo(row)} disabled={!memoEnabled}><FileText aria-hidden="true" />Записка</Button>
              </div>
            </Card>
          );
        })}
      </div>

      {selectedDepartment ? (
        <Card className="mt-6 p-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <h3 className="text-lg font-semibold">Вопросы службы: {selectedDepartment}</h3>
              <p className="mt-1 text-sm text-muted">Фильтр по полю службы и карточкам раздела “Готовность служб”.</p>
            </div>
            <Link href="/departments" className="inline-flex min-h-10 items-center justify-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              Сбросить фильтр
            </Link>
          </div>
          <div className="mt-4 grid gap-4">
            {selectedEntities.length ? (
              selectedEntities.map((entity) => <EntityCard key={entity.id} entityId={entity.id} />)
            ) : (
              <p className="rounded-md border border-border bg-surface-muted p-4 text-sm text-muted">
                По этой службе пока нет вопросов запуска. Создайте вопрос из строки службы.
              </p>
            )}
          </div>
        </Card>
      ) : null}

      <Card className="mt-6 p-4">
        <h3 className="font-semibold">Рабочее правило MVP</h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          Если итоговая готовность службы ниже 80% или один из критичных блоков ниже 50%, вопрос выносится на штаб запуска.
        </p>
      </Card>
    </>
  );
}

function buildDepartmentIssueInput(row: DepartmentReadinessView): NewEntityInput {
  return {
    type: "department",
    departmentName: row.name,
    title: `Готовность службы: ${row.name}`,
    section: "Готовность служб",
    riskLevel: riskLevelByDepartmentStatus(row.departmentStatus),
    status: row.departmentStatus === "Готово" ? "В работе" : "Под риском",
    description: `Служба: ${row.name}. Текущий статус: ${row.departmentStatus}. Люди: ${row.people}%. Стандарты: ${row.standards}%. Оборудование: ${row.equipment}%. Договоры: ${row.contracts}%. Обучение: ${row.training}%. Документы: ${row.documents}%. Итоговая готовность: ${Math.round(row.finalReadiness)}%.`,
    openingDateImpact: "Неготовность службы может повлиять на запуск объекта к плановой дате открытия",
    financialImpact: "Риск дополнительных расходов, простоев или снижения качества сервиса при запуске",
    operationalRisks: "Незакрытые разрывы по службе могут привести к сбоям операционной модели в первые дни открытия.",
    owner: row.owner,
    coOwner: "UPRO GROUP",
    dueDate: new Date().toISOString().slice(0, 10),
    ownerRequest: "Подтвердить приоритеты закрытия критичных разрывов по службе",
    uproPosition: "UPRO GROUP считает необходимым фиксировать готовность каждой службы до даты открытия и выносить критичные разрывы на штаб запуска"
  };
}

function getDepartmentIssueStats(items: LaunchEntity[]) {
  return items.reduce(
    (stats, item) => {
      const flags = getLaunchItemFlags(item);
      return {
        total: stats.total + 1,
        critical: stats.critical + (flags.isCritical ? 1 : 0),
        overdue: stats.overdue + (flags.isOverdue ? 1 : 0),
        owner: stats.owner + (flags.needsOwnerAttention ? 1 : 0)
      };
    },
    { total: 0, critical: 0, overdue: 0, owner: 0 }
  );
}

function departmentStatusTone(status: DepartmentStatus) {
  if (status === "Готово") {
    return "success";
  }

  if (status === "Под риском") {
    return "warning";
  }

  return "danger";
}

function readinessTone(value: number) {
  if (value >= 80) {
    return "success";
  }

  if (value >= 60) {
    return "warning";
  }

  return "danger";
}

function ReadinessCell({ value }: { value: number }) {
  return (
    <div>
      <Badge tone={readinessTone(value)}>{value}%</Badge>
    </div>
  );
}

function MobileReadiness({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-surface-muted p-2">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-semibold">{value}%</p>
    </div>
  );
}

function WeakZones({ row, compact = false }: { row: DepartmentReadinessView; compact?: boolean }) {
  const zones = getDepartmentWeakZones(row);

  return (
    <details className={compact ? "mt-2 text-xs" : "mt-3 rounded-md border border-border bg-surface-muted p-3"}>
      <summary className="cursor-pointer text-sm font-semibold">Что требуется для готовности</summary>
      {zones.length ? (
        <ul className="mt-2 grid gap-1.5 text-sm text-muted">
          {zones.map((zone) => (
            <li key={zone.label}>
              {zone.label}: {zone.value}% - {zone.action}.
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">Критичных разрывов ниже 70% нет.</p>
      )}
    </details>
  );
}

function Metric({ label, value, tone = "neutral" }: { label: string; value: string | number; tone?: "neutral" | "success" | "warning" | "danger" }) {
  return (
    <Card className="p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={tone === "danger" ? "mt-2 text-2xl font-semibold text-danger" : tone === "success" ? "mt-2 text-2xl font-semibold text-success" : tone === "warning" ? "mt-2 text-2xl font-semibold text-warning" : "mt-2 text-2xl font-semibold"}>
        {value}
      </p>
    </Card>
  );
}
