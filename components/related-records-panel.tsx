"use client";

import Link from "next/link";
import { Badge, Button, Card } from "@/components/ui";
import { getRelatedRecords, type RelationSourceType } from "@/lib/relations";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export function RelatedRecordsPanel({
  sourceType,
  sourceId,
  emptyActions,
  compact = false
}: {
  sourceType: RelationSourceType;
  sourceId: string;
  emptyActions?: React.ReactNode;
  compact?: boolean;
}) {
  const store = useStore();
  const records = getRelatedRecords(sourceType, sourceId, store);

  return (
    <Card className={compact ? "p-3" : "p-4"}>
      <div className="flex items-center justify-between gap-3">
        <h3 className={compact ? "text-base font-semibold" : "text-lg font-semibold"}>Связанные записи</h3>
        <Badge tone={records.length ? "success" : "warning"}>{records.length}</Badge>
      </div>
      <div className="mt-3 grid gap-2">
        {records.length ? records.map((record) => (
          <Link key={`${record.sourceType}-${record.sourceId}`} href={record.href} className="rounded-md border border-border bg-white p-3 hover:bg-[#f4f1e8]">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase text-muted">{record.label}</p>
                <p className="mt-1 line-clamp-2 text-sm font-medium">{record.title}</p>
                {(record.forwardedToClient || record.clientResponse) ? (
                  <div className="mt-2 space-y-1 text-xs text-muted">
                    <p>
                      Статус у заказчика:{" "}
                      <span className="font-medium text-foreground">{record.clientStatus || (record.forwardedToClient ? "Передано заказчику" : "Не передано")}</span>
                      {record.clientResponseAt ? `, ответ от ${formatDate(record.clientResponseAt)}` : ""}
                    </p>
                    {record.clientResponse ? <p className="line-clamp-2">Ответ: {record.clientResponse}</p> : null}
                  </div>
                ) : null}
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {record.status ? <Badge>{record.status}</Badge> : null}
                {record.forwardedToClient ? <Badge tone="warning">{record.clientStatus || "У заказчика"}</Badge> : null}
              </div>
            </div>
          </Link>
        )) : (
          <div className="rounded-md border border-dashed border-border p-3">
            <p className="text-sm font-medium">Связи пока не созданы.</p>
            <p className="mt-1 text-sm text-muted">Создайте бюджетную строку, вопрос запуска, записку, поручение или добавьте запись в повестку.</p>
            {emptyActions ? <div className="mt-3 flex flex-wrap gap-2">{emptyActions}</div> : null}
          </div>
        )}
      </div>
      {records.length && emptyActions ? (
        <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
          {emptyActions}
        </div>
      ) : null}
    </Card>
  );
}

export function RelationActionButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return <Button variant="secondary" onClick={onClick}>{children}</Button>;
}
