"use client";

import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { RiskBadge, StatusBadge } from "@/components/status-badge";
import { Badge, Card } from "@/components/ui";
import { entityTypeToRoute } from "@/lib/routes";
import { getLaunchItemFlags } from "@/lib/status";
import { useStore } from "@/lib/store";
import { formatDate } from "@/lib/utils";

export function OwnerActionsPage() {
  const { entities } = useStore();
  const items = entities
    .filter((item) => item.status !== "Закрыто" && item.status !== "Снято")
    .filter((item) => item.status === "Ожидает собственника" || (item.ownerActionRequired ?? item.ownerRequest).trim().length > 0 || item.escalationRequired)
    .sort((first, second) => {
      const firstCritical = getLaunchItemFlags(first).isCritical ? 0 : 1;
      const secondCritical = getLaunchItemFlags(second).isCritical ? 0 : 1;
      return firstCritical - secondCritical || new Date(first.dueDate).getTime() - new Date(second.dueDate).getTime();
    });

  return (
    <>
      <PageHeader
        title="Решения заказчика"
        description="Сводка всех вопросов, где требуется решение, согласование или эскалация заказчику / собственнику."
      />

      <Card className="overflow-hidden">
        <div className="border-b border-border p-4">
          <Badge tone="warning">требуют действия: {items.length}</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-surface-muted text-xs uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Вопрос</th>
                <th className="px-4 py-3">Раздел</th>
                <th className="px-4 py-3">Риск</th>
                <th className="px-4 py-3">Срок</th>
                <th className="px-4 py-3">Что требуется</th>
                <th className="px-4 py-3">Финансовое влияние</th>
                <th className="px-4 py-3">Статус</th>
                <th className="px-4 py-3">Открыть</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} className="border-t border-border align-top">
                  <td className="px-4 py-3 font-medium">{item.title}</td>
                  <td className="px-4 py-3">{item.section}</td>
                  <td className="px-4 py-3"><RiskBadge level={item.riskLevel} /></td>
                  <td className="px-4 py-3">{formatDate(item.dueDate)}</td>
                  <td className="px-4 py-3 text-muted">{item.ownerActionRequired || item.ownerRequest || item.escalationReason}</td>
                  <td className="px-4 py-3 text-muted">{item.financialImpact}</td>
                  <td className="px-4 py-3"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3">
                    <Link href={`/${entityTypeToRoute[item.type]}/${item.id}/edit`} className="font-medium text-primary">
                      Открыть
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!items.length ? (
          <div className="p-8 text-center">
            <h3 className="text-lg font-semibold">Нет вопросов для решения заказчика</h3>
            <p className="mt-2 text-sm text-muted">Все открытые вопросы сейчас находятся в работе команды запуска.</p>
          </div>
        ) : null}
      </Card>
    </>
  );
}
