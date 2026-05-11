"use client";

import { Badge } from "@/components/ui";
import type { ClientForwardingFields } from "@/lib/types";
import { formatDateTime } from "@/lib/utils";

export function ClientStatusBlock({ item }: { item: ClientForwardingFields }) {
  return (
    <section className="rounded-md border border-border bg-surface-muted p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-base font-semibold">Статус у заказчика</h3>
          <p className="mt-1 text-sm text-muted">
            {item.forwardedToClient ? "Передано заказчику / собственнику" : "Не передано заказчику / собственнику"}
          </p>
        </div>
        <Badge tone={item.clientStatus === "Согласовано" ? "success" : item.clientStatus === "Отклонено" ? "danger" : item.forwardedToClient ? "warning" : "neutral"}>
          {item.clientStatus || "Не передано"}
        </Badge>
      </div>
      <dl className="mt-4 grid gap-3 md:grid-cols-2">
        <Info label="Дата передачи" value={item.clientForwardedAt ? formatDateTime(item.clientForwardedAt) : "Не передано"} />
        <Info label="Кто передал" value={item.clientForwardedBy || "Не указано"} />
        <Info label="Статус ответа" value={item.clientStatus || "Не передано"} />
        <Info label="Дата ответа" value={item.clientResponseAt ? formatDateTime(item.clientResponseAt) : "Ответ не получен"} />
        <div className="md:col-span-2">
          <Info label="Текст ответа" value={item.clientResponse || "Ответ не зафиксирован"} />
        </div>
      </dl>
    </section>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="mt-1 text-sm leading-5">{value}</dd>
    </div>
  );
}
