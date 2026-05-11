"use client";

import { CheckSquare } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { RiskLevel, StaffReadiness } from "@/lib/types";
import { percent } from "@/lib/utils";

export function StaffingPageContent() {
  const { staffing, entities, addEntity } = useStore();
  const [createdTitle, setCreatedTitle] = useState("");
  const rows = useMemo(() => staffing.map(toStaffingRow), [staffing]);
  const totals = {
    planned: rows.reduce((sum, item) => sum + item.planned, 0),
    hired: rows.reduce((sum, item) => sum + item.hired, 0),
    deficit: rows.reduce((sum, item) => sum + item.deficit, 0),
    trained: rows.reduce((sum, item) => sum + item.trained, 0),
    untrained: rows.reduce((sum, item) => sum + item.untrained, 0),
    readiness: rows.reduce((sum, item) => sum + item.readiness, 0) / Math.max(rows.length, 1)
  };

  const createLaunchIssue = (row: StaffingRow) => {
    const title = `Готовность персонала: ${row.department}`;
    const existing = entities.find((item) => item.type === "staffing" && item.title === title);
    if (existing) {
      setCreatedTitle(`Вопрос уже есть: ${title}`);
      return;
    }

    addEntity({
      type: "staffing",
      title,
      section: "Персонал",
      riskLevel: riskLevelByStaffingStatus(row.staffingStatus),
      status: row.staffingStatus === "Готово" ? "В работе" : "Под риском",
      description: `План: ${row.planned}. Нанято: ${row.hired}. Обучено: ${row.trained}. Дефицит: ${row.deficit}. Не обучено: ${row.untrained}.`,
      openingDateImpact: "Недостаточная готовность персонала может повлиять на запуск службы к плановой дате открытия",
      financialImpact: "Риск роста ФОТ до запуска или нехватки персонала при открытии",
      operationalRisks: "Недостаточная укомплектованность или обучение смен может привести к сбоям сервиса в первые дни запуска.",
      owner: row.department,
      coOwner: "HR / Генеральный менеджер",
      dueDate: new Date().toISOString().slice(0, 10),
      ownerRequest: "Утвердить график выхода персонала и приоритеты закрытия критичных позиций",
      uproPosition: "UPRO GROUP считает необходимым контролировать готовность персонала по каждой службе до даты открытия"
    });
    setCreatedTitle(`Создан вопрос запуска: ${title}`);
  };

  return (
    <>
      <PageHeader
        title="Персонал"
        description="Найм, обучение и готовность команд по ключевым службам курортного отеля."
      />
      <div className="mb-5 grid gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Metric label="Общий план" value={totals.planned} />
        <Metric label="Нанято" value={totals.hired} />
        <Metric label="Дефицит" value={totals.deficit} tone={totals.deficit > 0 ? "warning" : "success"} />
        <Metric label="Обучено" value={totals.trained} />
        <Metric label="Не обучено" value={totals.untrained} tone={totals.untrained > 0 ? "warning" : "success"} />
        <Metric label="Средняя готовность" value={percent(totals.readiness)} tone={totals.readiness < 65 ? "danger" : totals.readiness >= 80 ? "success" : "warning"} />
      </div>
      {createdTitle ? (
        <div className="mb-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm font-medium text-success">
          {createdTitle}
        </div>
      ) : null}
      <div className="overflow-hidden rounded-md border border-border bg-surface">
        <div className="grid grid-cols-[1.25fr_90px_90px_90px_100px_110px_150px_190px_190px] gap-4 border-b border-border bg-surface-muted px-4 py-3 text-sm font-semibold max-xl:hidden">
          <div>Служба</div>
          <div>План</div>
          <div>Нанято</div>
          <div>Дефицит</div>
          <div>Обучено</div>
          <div>Не обучено</div>
          <div>Готовность</div>
          <div>Статус</div>
          <div>Действие</div>
        </div>
        {rows.map((item) => {
          return (
            <div key={item.id} className="grid gap-3 border-b border-border px-4 py-4 last:border-b-0 xl:grid-cols-[1.25fr_90px_90px_90px_100px_110px_150px_190px_190px] xl:items-center">
              <div>
                <p className="font-medium">{item.department}</p>
                <p className="text-sm text-muted xl:hidden">
                  План {item.planned}, нанято {item.hired}, дефицит {item.deficit}, обучено {item.trained}, не обучено {item.untrained}
                </p>
              </div>
              <div className="hidden xl:block">{item.planned}</div>
              <div className="hidden xl:block">{item.hired}</div>
              <div className="hidden xl:block">{item.deficit}</div>
              <div className="hidden xl:block">{item.trained}</div>
              <div className="hidden xl:block">{item.untrained}</div>
              <Badge tone={item.readiness >= 80 && item.deficit === 0 ? "success" : item.readiness < 50 || item.deficit >= 10 ? "danger" : "warning"}>
                {percent(item.readiness)}
              </Badge>
              <Badge tone={staffingStatusTone(item.staffingStatus)}>{item.staffingStatus}</Badge>
              <Button variant="secondary" onClick={() => createLaunchIssue(item)}>
                <CheckSquare aria-hidden="true" />
                Создать вопрос запуска
              </Button>
            </div>
          );
        })}
      </div>
      <Card className="mt-6 p-4">
        <h3 className="font-semibold">Рабочее правило MVP</h3>
        <p className="mt-2 text-sm leading-6 text-muted">
          Если готовность службы ниже 65%, дефицит больше 0 или не обучено более 20% нанятых сотрудников, вопрос выносится на ежедневный штаб запуска.
        </p>
      </Card>
    </>
  );
}

type StaffingStatus = "Готово" | "Под риском по обучению" | "Под риском по найму" | "Критический дефицит";

type StaffingRow = StaffReadiness & {
  department: string;
  deficit: number;
  untrained: number;
  readiness: number;
  staffingStatus: StaffingStatus;
};

function toStaffingRow(item: StaffReadiness): StaffingRow {
  const department = normalizeDepartmentName(item.department);
  const deficit = Math.max(item.planned - item.hired, 0);
  const untrained = Math.max(item.hired - item.trained, 0);
  const readiness = item.planned > 0 ? (item.trained / item.planned) * 100 : 0;

  return {
    ...item,
    department,
    deficit,
    untrained,
    readiness,
    staffingStatus: getStaffingStatus(readiness, deficit)
  };
}

function normalizeDepartmentName(name: string) {
  if (name === "Housekeeping") {
    return "Служба уборки номерного фонда";
  }

  if (name === "F&B") {
    return "Служба питания";
  }

  return name;
}

function getStaffingStatus(readiness: number, deficit: number): StaffingStatus {
  if (readiness < 50 || deficit >= 10) {
    return "Критический дефицит";
  }

  if (readiness >= 80 && deficit === 0) {
    return "Готово";
  }

  if (readiness < 65) {
    return "Под риском по обучению";
  }

  if (deficit > 0) {
    return "Под риском по найму";
  }

  return "Готово";
}

function staffingStatusTone(status: StaffingStatus) {
  if (status === "Готово") {
    return "success";
  }

  if (status === "Критический дефицит") {
    return "danger";
  }

  return "warning";
}

function riskLevelByStaffingStatus(status: StaffingStatus): RiskLevel {
  if (status === "Критический дефицит") {
    return "Критический";
  }

  if (status === "Под риском по обучению" || status === "Под риском по найму") {
    return "Высокий";
  }

  return "Средний";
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
