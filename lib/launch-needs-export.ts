import type { LaunchNeed } from "@/lib/types";
import { downloadBlob } from "@/lib/export-docx";
import { formatDate } from "@/lib/utils";

export async function exportLaunchNeedsXlsx(needs: LaunchNeed[]) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const append = (name: string, rows: unknown[]) => XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), name);

  append("Все потребности", needs.map(toRow));
  append("Критично к открытию", needs.filter((item) => item.criticalForOpening).map(toRow));
  append("Можно перенести", needs.filter((item) => item.canBeDeferred).map(toRow));
  append("По службам", groupRows(needs, "departmentName"));
  append("По месяцам", groupRows(needs, "periodMonth"));
  append("Без источника оплаты", needs.filter((item) => item.paymentOwner === "Не определено").map(toRow));

  const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  downloadBlob(`launch-needs-${new Date().toISOString().slice(0, 10)}.xlsx`, new Blob([output], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  }));
}

function toRow(item: LaunchNeed) {
  return {
    "Служба": item.departmentName || "",
    "Подслужба": item.subdepartmentName || "",
    "Аутлет": item.outletName || "",
    "Группа": item.needGroup || "",
    "Категория": item.needCategory || "",
    "Позиция": item.needItem,
    "Количество": item.quantity ?? "",
    "Ед.": item.unit || "",
    "Цена": item.unitPrice ?? "",
    "Сумма": item.totalAmount,
    "Месяц": item.periodMonth ? formatDate(item.periodMonth) : item.needPeriod || "",
    "Тип бюджета": item.budgetType || "",
    "Плательщик": item.paymentOwner || "",
    "Выдали": item.issuedAmount,
    "Оплачено": item.paidAmount,
    "Остаток": item.remainingNeedAmount,
    "Статус": item.status,
    "Приоритет": item.priority,
    "Критично к открытию": item.criticalForOpening ? "Да" : "Нет",
    "Можно перенести": item.canBeDeferred ? "Да" : "Нет",
    "Ответственный": item.responsible || "",
    "Согласующий": item.approver || "",
    "Комментарий": item.comment || ""
  };
}

function groupRows(needs: LaunchNeed[], field: "departmentName" | "periodMonth") {
  const groups = new Map<string, LaunchNeed[]>();
  needs.forEach((item) => {
    const key = field === "periodMonth" ? item.periodMonth || "Без месяца" : item.departmentName || "Без службы";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  });

  return [...groups.entries()].map(([key, items]) => ({
    [field === "periodMonth" ? "Месяц" : "Служба"]: field === "periodMonth" && key !== "Без месяца" ? formatDate(key) : key,
    "Позиций": items.length,
    "Общая потребность": items.reduce((total, item) => total + item.totalAmount, 0),
    "Оплачено": items.reduce((total, item) => total + item.paidAmount, 0),
    "Остаток": items.reduce((total, item) => total + item.remainingNeedAmount, 0),
    "Критично": items.filter((item) => item.criticalForOpening).length,
    "Без источника оплаты": items.filter((item) => item.paymentOwner === "Не определено").length
  }));
}
