"use client";

import { PageHeader } from "@/components/page-header";
import { MeetingSectionTabs } from "@/components/section-tabs";
import { Badge, Card } from "@/components/ui";
import { getBlockStatus, getItemsForBlock, readinessBlocks } from "@/lib/management";
import { useStore } from "@/lib/store";

export function GoNoGoPageContent() {
  const { entities, launchScenarios } = useStore();
  const activeScenario = launchScenarios.find((item) => item.isActive);
  const blocks = readinessBlocks.map((block) => {
    const items = getItemsForBlock(entities, block.keywords, block.types);
    return { ...block, ...getBlockStatus(items) };
  });
  const blocksWithData = blocks.filter((block) => block.status !== "Недостаточно данных");
  const criticalNotReady = blocks.filter((block) => block.status === "Не готово").length;
  const risky = blocks.filter((block) => block.status === "Под риском").length;
  const conclusion = !blocksWithData.length
    ? "Недостаточно данных"
    : criticalNotReady > 2
      ? "Открытие не рекомендуется"
      : criticalNotReady || risky > 3
        ? "Можно открывать только в формате soft opening"
        : "Можно открывать";

  return (
    <>
      <PageHeader
        title="Решение о готовности к открытию"
        description="Go / No-Go экран для принятия управленческого решения по запуску объекта."
      />
      <MeetingSectionTabs />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {blocks.map((block) => (
          <Card key={block.title} className="p-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{block.title}</h3>
              <Badge tone={block.status === "Готово" ? "success" : block.status === "Не готово" ? "danger" : block.status === "Под риском" ? "warning" : "neutral"}>
                {block.status}
              </Badge>
            </div>
            <p className="mt-4 text-3xl font-semibold">{block.readiness}%</p>
            <div className="mt-4 grid gap-2 text-sm text-muted">
              <p>Критические открытые: {block.critical}</p>
              <p>Просроченные: {block.overdue}</p>
              <p>Решения заказчика: {block.owner}</p>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-6 p-6">
        <p className="text-sm font-medium text-muted">Общий вывод</p>
        <h3 className="mt-2 text-3xl font-semibold">{conclusion}</h3>
        <div className="mt-5 rounded-md border border-border bg-surface-muted p-4">
          <p className="text-sm font-semibold">Активный сценарий запуска</p>
          <p className="mt-2 text-sm leading-6 text-muted">
            {activeScenario ? `${activeScenario.name}: ${activeScenario.description}. Финансовое влияние: ${activeScenario.financialImpact}` : "Активный сценарий не выбран. Для полноценного Go / No-Go необходимо выбрать сценарий запуска."}
          </p>
        </div>
      </Card>
    </>
  );
}
