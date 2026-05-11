"use client";

import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { RiskBadge, StatusBadge } from "@/components/status-badge";
import { Badge, Card } from "@/components/ui";
import { entityTypeToRoute } from "@/lib/routes";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";

export function UproPositionPage() {
  const { entities } = useStore();
  const items = entities
    .filter((item) => item.status !== "Закрыто" && item.status !== "Снято")
    .filter((item) => getLaunchItemFlags(item).isCritical)
    .sort((first, second) => new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime());

  return (
    <>
      <PageHeader
        title="Позиция UPRO GROUP"
        description="Сводка критических вопросов с управленческой позицией и рекомендацией команды запуска."
      />

      <div className="grid gap-4">
        {items.length ? (
          items.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                <div>
                  <div className="flex flex-wrap gap-2">
                    <RiskBadge level={item.riskLevel} />
                    <StatusBadge status={item.status} />
                    <Badge>{item.section}</Badge>
                    <Badge tone={getLaunchItemFlags(item).needsMemo ? "warning" : "success"}>
                      {getLaunchItemFlags(item).needsMemo ? "нужна записка" : "записка не требуется"}
                    </Badge>
                  </div>
                  <h3 className="mt-3 text-xl font-semibold">{item.title}</h3>
                </div>
                <Link href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
                  Открыть
                </Link>
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Info label="Суть вопроса" value={item.description} />
                <Info label="Влияние на открытие" value={item.openingDateImpact} />
                <Info label="Финансовое влияние" value={item.financialImpact} />
                <Info label="Позиция UPRO GROUP" value={item.uproPosition} />
                <Info label="Рекомендация UPRO GROUP" value={item.uproRecommendation || item.uproPosition} />
                <Info label="Нужна ли служебная записка" value={getLaunchItemFlags(item).needsMemo ? "Да" : "Нет"} />
              </div>
            </Card>
          ))
        ) : (
          <Card className="p-8 text-center">
            <h3 className="text-lg font-semibold">Нет критических вопросов</h3>
            <p className="mt-2 text-sm text-muted">Критические вопросы появятся здесь автоматически после изменения уровня риска.</p>
          </Card>
        )}
      </div>
    </>
  );
}

function Info({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-sm leading-6">{value || "Не указано"}</p>
    </div>
  );
}
