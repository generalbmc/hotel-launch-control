"use client";

import { AlertTriangle, CheckCircle2, Trash2, Wand2 } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { launchTemplateTitles } from "@/lib/launch-template";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";

export function SetupLaunchTemplate() {
  const { entities, createLaunchItemsFromTemplate, clearTemplateItemsForObject } = useStore();
  const [objectName, setObjectName] = useState("Курортный отель, Судак");
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const isDev = process.env.NODE_ENV !== "production";
  const templateItems = useMemo(
    () => entities.filter((item) => item.object === objectName && launchTemplateTitles.includes(item.title)),
    [entities, objectName]
  );
  const stats = {
    total: templateItems.length,
    critical: templateItems.filter((item) => getLaunchItemFlags(item).isCritical).length,
    owner: templateItems.filter((item) => getLaunchItemFlags(item).needsOwnerAttention).length,
    memo: templateItems.filter((item) => getLaunchItemFlags(item).needsMemo).length
  };
  const hasTemplate = stats.total > 0;

  const createTemplate = async () => {
    setIsLoading(true);
    setSuccessMessage("");
    setErrorMessage("");

    try {
      await new Promise((resolve) => window.setTimeout(resolve, 0));
      const result = createLaunchItemsFromTemplate(objectName);
      if (result.createdCount === 0) {
        setErrorMessage("Типовой набор уже создан для выбранного объекта. Повторное создание заблокировано.");
      } else {
        setSuccessMessage(`Создано вопросов: ${result.createdCount}. Пропущено дублей: ${result.skippedCount}.`);
      }
    } catch {
      setErrorMessage("Не удалось создать типовой набор вопросов. Повторите попытку или очистите шаблонные вопросы в dev-режиме.");
    } finally {
      setIsLoading(false);
    }
  };

  const clearTemplate = () => {
    const removed = clearTemplateItemsForObject(objectName);
    setSuccessMessage(`Очищено типовых вопросов: ${removed}.`);
    setErrorMessage("");
  };

  return (
    <>
      <PageHeader
        title="Создать штаб запуска из шаблона"
        description="Быстрое первичное заполнение объекта типовым набором вопросов pre-opening."
      />

      <div className="grid gap-6 xl:grid-cols-[420px_1fr]">
        <Card className="p-5">
          <label className="flex flex-col gap-1.5 text-sm font-medium">
            <span>Объект</span>
            <select className={inputClass} value={objectName} onChange={(event) => setObjectName(event.target.value)}>
              <option>Курортный отель, Судак</option>
            </select>
          </label>
          <Button className="mt-4 w-full" onClick={() => void createTemplate()} disabled={isLoading || hasTemplate}>
            <Wand2 aria-hidden="true" />
            {isLoading ? "Создаём типовой набор..." : hasTemplate ? "Типовой набор уже создан" : "Создать типовой набор вопросов запуска"}
          </Button>
          {successMessage ? (
            <div className="mt-4 rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-success">
              <div className="flex items-center gap-2 font-medium">
                <CheckCircle2 aria-hidden="true" />
                {successMessage}
              </div>
            </div>
          ) : null}
          {errorMessage ? (
            <div className="mt-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-danger">
              <div className="flex items-center gap-2 font-medium">
                <AlertTriangle aria-hidden="true" />
                {errorMessage}
              </div>
            </div>
          ) : null}
          {isDev ? (
            <Button className="mt-3 w-full" variant="danger" onClick={clearTemplate} disabled={!hasTemplate || isLoading}>
              <Trash2 aria-hidden="true" />
              Очистить типовые вопросы объекта
            </Button>
          ) : null}
        </Card>

        <Card className="p-5">
          <h3 className="text-xl font-semibold">Статус шаблона по объекту</h3>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Metric label="Создано вопросов" value={stats.total} />
            <Metric label="Критические" value={stats.critical} />
            <Metric label="Ожидают заказчика" value={stats.owner} />
            <Metric label="Требуют записки" value={stats.memo} />
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-xl font-semibold">Что будет создано</h3>
          <p className="mt-2 text-sm leading-6 text-muted">
            30 launch_items по категориям: Документы, Продажи, Персонал, Номерной фонд, Housekeeping, F&B,
            Инженерия, Подрядчики, Пляж и IT. Каждый вопрос получит владельца, срок, статус и базовую позицию UPRO GROUP.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {["Документы", "Продажи", "Персонал", "Номерной фонд", "Housekeeping", "F&B", "Инженерия", "Подрядчики", "Пляж", "IT"].map((item) => (
              <Badge key={item}>{item}</Badge>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-surface-muted p-3">
      <p className="text-2xl font-semibold">{value}</p>
      <p className="mt-1 text-xs text-muted">{label}</p>
    </div>
  );
}
