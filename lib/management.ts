import type { LaunchEntity } from "@/lib/types";
import { getLaunchItemFlags } from "@/lib/status";

export const readinessBlocks = [
  { title: "Документы и разрешения", keywords: ["документ", "разреш", "зос", "классификац"], types: ["document"] },
  { title: "Продажи и бронирования", keywords: ["продаж", "бронир", "канал", "возврат"], types: [] },
  { title: "Персонал", keywords: ["персонал", "штат", "ваканс", "фот"], types: ["staffing"] },
  { title: "Номерной фонд", keywords: ["номер", "дефект", "фонд"], types: [] },
  { title: "Housekeeping", keywords: ["housekeeping", "бель", "уборк", "hk"], types: [] },
  { title: "F&B", keywords: ["f&b", "завтрак", "меню", "кухн", "продукт"], types: [] },
  { title: "Инженерия", keywords: ["инжен", "оборуд", "сигнализац", "вентиляц"], types: [] },
  { title: "Пляж и безопасность", keywords: ["пляж", "безопас", "водн"], types: [] },
  { title: "IT", keywords: ["it", "pms", "замк", "бронир"], types: [] },
  { title: "Договоры и закупки", keywords: ["договор", "закуп", "постав", "подряд"], types: ["contract", "procurement", "contractor-note"] }
];

export function getItemsForBlock(items: LaunchEntity[], keywords: string[], types: string[]) {
  return items.filter((item) => {
    const haystack = `${item.section} ${item.title} ${item.description}`.toLowerCase();
    return types.includes(item.type) || keywords.some((keyword) => haystack.includes(keyword));
  });
}

export function getBlockStatus(items: LaunchEntity[]) {
  if (!items.length) {
    return { readiness: 0, status: "Недостаточно данных", critical: 0, overdue: 0, owner: 0 };
  }

  const active = items.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const critical = active.filter((item) => getLaunchItemFlags(item).isCritical).length;
  const overdue = active.filter((item) => getLaunchItemFlags(item).isOverdue).length;
  const owner = active.filter((item) => getLaunchItemFlags(item).needsOwnerAttention).length;
  const readiness = Math.max(0, Math.round(((items.length - active.length) / items.length) * 100));
  const status = critical || overdue ? "Не готово" : owner || active.length ? "Под риском" : "Готово";
  return { readiness, status, critical, overdue, owner };
}
