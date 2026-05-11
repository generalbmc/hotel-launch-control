"use client";

import { Card } from "@/components/ui";
import { useStore } from "@/lib/store";
import { formatDateTime } from "@/lib/utils";

export function AuditHistory({ entityType, entityId }: { entityType: string; entityId: string }) {
  const { getAuditFor } = useStore();
  const items = getAuditFor(entityType, entityId);

  return (
    <Card className="p-4">
      <h3 className="text-lg font-semibold">История изменений</h3>
      <div className="mt-4 grid gap-3">
        {items.length ? (
          items.map((item) => (
            <div key={item.id} className="rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                <span>{formatDateTime(item.createdAt)}</span>
                <span>{item.changedBy ?? "Не указано"}</span>
                <span>{item.fieldName}</span>
              </div>
              <p className="mt-2 text-sm">
                Было: <span className="text-muted">{item.oldValue || "пусто"}</span>
              </p>
              <p className="mt-1 text-sm">
                Стало: <span className="font-medium">{item.newValue || "пусто"}</span>
              </p>
              {item.comment ? <p className="mt-2 text-sm text-muted">{item.comment}</p> : null}
            </div>
          ))
        ) : (
          <p className="text-sm text-muted">Изменений пока нет.</p>
        )}
      </div>
    </Card>
  );
}
