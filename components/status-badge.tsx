import { Badge } from "@/components/ui";
import type { RiskLevel, Status } from "@/lib/types";

export function StatusBadge({ status }: { status: Status }) {
  if (status === "Ожидает собственника") {
    return <Badge className="border-yellow-400 bg-yellow-100 text-yellow-900">Ожидает заказчика / собственника</Badge>;
  }

  if (status === "Просрочено") {
    return <Badge className="border-red-500 bg-white text-danger">{status}</Badge>;
  }

  const tone = status === "Закрыто" ? "success" : status === "Под риском" || status.includes("Ожидает") ? "warning" : "neutral";
  return <Badge tone={tone}>{status}</Badge>;
}

export function RiskBadge({ level }: { level: RiskLevel }) {
  const tone = level === "Критический" ? "critical" : level === "Высокий" ? "danger" : level === "Средний" ? "warning" : "success";
  return <Badge tone={tone}>{level}</Badge>;
}
