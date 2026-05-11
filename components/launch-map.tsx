"use client";

import { Download } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { OwnerPackageSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card } from "@/components/ui";
import { downloadDocx } from "@/lib/export-docx";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import type { DocumentSettings, LaunchEntity } from "@/lib/types";
import { cn } from "@/lib/utils";

const areas = [
  { title: "Документы", keywords: ["документ", "разреш", "санитар"], types: ["document"] },
  { title: "Персонал", keywords: ["персонал", "обуч", "найм"], types: ["staffing"] },
  { title: "Номерной фонд", keywords: ["номер", "ключ", "замк", "бель"], types: ["procurement"] },
  { title: "F&B", keywords: ["f&b", "пищеблок", "ресторан", "меню"], types: [] },
  { title: "Инженерия", keywords: ["инжен", "техничес", "вентиляц", "сигнализац"], types: [] },
  { title: "Пляж", keywords: ["пляж"], types: ["contract"] },
  { title: "IT", keywords: ["it", "pms", "бронир", "замк"], types: [] },
  { title: "Договоры", keywords: ["договор", "sla"], types: ["contract"] },
  { title: "Закупки", keywords: ["закуп", "поставка", "комплектац"], types: ["procurement"] },
  { title: "Подрядчики", keywords: ["подрядчик"], types: ["contractor-note"] }
];

export function LaunchMap() {
  const { entities, propertySettings, brandSettings } = useStore();
  const active = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const mapRows = areas.map((area) => buildLaunchMapRow(area, active));

  return (
    <>
      <PageHeader
        title="Карта запуска"
        description="Управленческая карта зон запуска: где нет данных, где есть высокие риски и где открыты критические вопросы."
        actions={
          <Button data-readonly-safe="true" variant="secondary" onClick={() => void downloadDocx("Карта-запуска.docx", launchMapToDocxParagraphs(mapRows, { property: propertySettings, brand: brandSettings }))}>
            <Download aria-hidden="true" />
            Скачать карту запуска
          </Button>
        }
      />
      <OwnerPackageSectionTabs />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
        {mapRows.map((area) => {
          return (
            <Card
              key={area.title}
              className={cn(
                "p-4",
                area.state === "green" && "border-emerald-200 bg-emerald-50",
                area.state === "yellow" && "border-amber-200 bg-amber-50",
                area.state === "red" && "border-red-200 bg-red-50",
                area.state === "grey" && "border-border bg-surface-muted"
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-semibold">{area.title}</h3>
                <Badge tone={area.state === "red" ? "danger" : area.state === "yellow" ? "warning" : area.state === "green" ? "success" : "neutral"}>
                  {area.state === "red" ? "красный" : area.state === "yellow" ? "жёлтый" : area.state === "green" ? "зелёный" : "нет данных"}
                </Badge>
              </div>
              <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                <Metric label="всего" value={area.items.length} />
                <Metric label="критич." value={area.critical.length} />
                <Metric label="проср." value={area.overdue.length} />
              </div>
              <div className="mt-4 grid gap-2">
                {area.items.slice(0, 3).map((item) => (
                  <p key={item.id} className="line-clamp-2 text-sm text-muted">{item.title}</p>
                ))}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}

function matchesArea(item: LaunchEntity, keywords: string[], types: string[]) {
  const haystack = `${item.section} ${item.title} ${item.description}`.toLowerCase();
  return types.includes(item.type) || keywords.some((keyword) => haystack.includes(keyword));
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md bg-white/70 p-2">
      <p className="text-lg font-semibold">{value}</p>
      <p className="text-xs text-muted">{label}</p>
    </div>
  );
}

type LaunchMapRow = ReturnType<typeof buildLaunchMapRow>;

function buildLaunchMapRow(area: (typeof areas)[number], active: LaunchEntity[]) {
  const items = active.filter((item) => matchesArea(item, area.keywords, area.types));
  const critical = items.filter((item) => item.riskLevel === "Критический");
  const high = items.filter((item) => item.riskLevel === "Высокий");
  const overdue = items.filter((item) => getLaunchItemFlags(item).isOverdue);
  const state = !items.length ? "grey" : critical.length ? "red" : high.length ? "yellow" : "green";

  return { ...area, items, critical, high, overdue, state };
}

function launchMapToDocxParagraphs(rows: LaunchMapRow[], settings: DocumentSettings) {
  const stateLabels: Record<LaunchMapRow["state"], string> = {
    green: "Зелёный",
    yellow: "Жёлтый",
    red: "Красный",
    grey: "Нет данных"
  };
  const red = rows.filter((row) => row.state === "red").length;
  const yellow = rows.filter((row) => row.state === "yellow").length;

  return [
    { text: "Карта запуска", heading: true },
    { text: `Дата: ${new Date().toLocaleDateString("ru-RU")}` },
    { text: `Объект: ${settings.property.name}` },
    { text: `Номер документа: КЗ-${new Date().getFullYear()}` },
    { text: `Статус документа: Рабочая версия` },
    { text: settings.brand.documentSignature },
    { text: `Краткий вывод: красных зон ${red}, жёлтых зон ${yellow}. Приоритет штаба: закрыть критические и просроченные вопросы до следующего совещания.` },
    { text: "" },
    ...rows.flatMap((row) => [
      { text: row.title, heading: true },
      { text: `Статус: ${stateLabels[row.state]}` },
      { text: `Критические вопросы: ${row.critical.length}` },
      { text: `Просроченные вопросы: ${row.overdue.length}` },
      { text: row.items.length ? `Краткий вывод: ${row.items.slice(0, 3).map((item) => item.title).join("; ")}.` : "Краткий вывод: данных по зоне пока нет." },
      { text: "" }
    ])
  ];
}
