"use client";

import { Children, Fragment, isValidElement } from "react";
import { Badge } from "@/components/ui";
import { useReadonlyMode } from "@/lib/readonly";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

function filterReadonlyActions(node: React.ReactNode): React.ReactNode {
  return Children.map(node, (child) => {
    if (!isValidElement(child)) {
      return null;
    }

    const props = child.props as { children?: React.ReactNode; "data-readonly-safe"?: string };

    if (child.type === Fragment) {
      const nested = filterReadonlyActions(props.children);
      return nested ? <>{nested}</> : null;
    }

    return props["data-readonly-safe"] === "true" ? child : null;
  });
}

export function PageHeader({
  title,
  description,
  actions
}: {
  title: string;
  description: string;
  actions?: React.ReactNode;
}) {
  const readonly = useReadonlyMode();
  const { propertySettings } = useStore();
  const visibleActions = readonly ? filterReadonlyActions(actions) : actions;

  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div>
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <p className="text-sm font-medium text-primary">{propertySettings.name}</p>
          <Badge tone={propertySettings.realMode ? "success" : "neutral"}>{propertySettings.realMode ? "Реальный объект" : "Демо"}</Badge>
          <Badge tone="neutral">Открытие: {propertySettings.plannedOpeningDate ? formatDate(propertySettings.plannedOpeningDate) : "не указано"}</Badge>
          <Badge tone={propertySettings.currentStatus?.includes("рис") ? "warning" : "neutral"}>{propertySettings.currentStatus || "Статус не указан"}</Badge>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted">{description}</p>
        {readonly ? <p className="mt-2 text-xs font-medium text-muted">Режим только просмотра: создание и редактирование скрыты в основных действиях.</p> : null}
      </div>
      {visibleActions ? <div className="flex flex-wrap gap-2">{visibleActions}</div> : null}
    </div>
  );
}
