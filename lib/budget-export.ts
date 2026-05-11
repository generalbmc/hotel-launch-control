import { calculateBudgetKpis, calculateCashGap, calculateManagementFee, money } from "@/lib/budget";
import type { BudgetAccount, BudgetAssumption, BudgetLine, ManagementFeeSettings } from "@/lib/types";
import { downloadBlob } from "@/lib/export-docx";
import { formatDate } from "@/lib/utils";

export async function exportBudgetLinesXlsx(lines: BudgetLine[]) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const sheets = [
    ["Все бюджетные строки", lines],
    ["Бюджет запуска", lines.filter((line) => line.budgetType === "Бюджет запуска")],
    ["Операционный бюджет", lines.filter((line) => line.budgetType === "Операционный бюджет")],
    ["ФОТ", lines.filter((line) => line.category === "ФОТ")],
    ["Решения заказчика", lines.filter((line) => line.ownerDecisionRequired)]
  ] as const;

  sheets.forEach(([name, sheetLines]) => {
    const worksheet = XLSX.utils.json_to_sheet(sheetLines.map(toExportRow));
    XLSX.utils.book_append_sheet(workbook, worksheet, name);
  });

  const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  downloadBlob(`budget-lines-${new Date().toISOString().slice(0, 10)}.xlsx`, new Blob([output], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  }));
}

export async function exportBudgetModelXlsx({
  lines,
  accounts,
  assumptions,
  managementFeeSettings,
  format
}: {
  lines: BudgetLine[];
  accounts: BudgetAccount[];
  assumptions: BudgetAssumption[];
  managementFeeSettings: ManagementFeeSettings;
  format: string;
}) {
  const XLSX = await import("xlsx");
  const workbook = XLSX.utils.book_new();
  const append = (name: string, rows: unknown[]) => XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(rows), name);

  if (format === "Короткий отчёт заказчику / собственнику") {
    const kpis = calculateBudgetKpis(lines);
    const cashGap = calculateCashGap(lines);
    append("Краткий вывод", [
      { "Показатель": "Сколько требуется до открытия", "Значение": money(kpis.preopeningTotal) },
      { "Показатель": "ФОТ до открытия", "Значение": money(kpis.fotBeforeOpening) },
      { "Показатель": "Cash gap", "Значение": money(cashGap.total) }
    ]);
    append("Что на согласовании", lines.filter((line) => line.status === "На согласовании").map(toExportRow));
    append("Что должен решить собственник", lines.filter((line) => line.ownerDecisionRequired || line.paymentOwner === "Не определено").map(toExportRow));
    append("Cash gap", cashGap.byMonth.map((row) => ({ "Месяц": formatDate(row.month), "Cash gap": row.amount })));
    append("Приложение: ключевые строки", lines.filter((line) => line.status === "На согласовании" || line.paymentOwner !== "Объект").map(toExportRow));
  } else if (format === "Только budget_lines") {
    append("budget_lines", lines.map((line) => toModelRow(line, accounts)));
  } else if (format === "Только pre-opening") {
    append("Pre-opening", lines.filter((line) => line.budgetType === "Бюджет запуска").map((line) => toModelRow(line, accounts)));
  } else if (format === "Только ФОТ") {
    append("ФОТ", lines.filter((line) => line.category === "ФОТ").map((line) => toModelRow(line, accounts)));
  } else {
    const cashGap = calculateCashGap(lines);
    const managementFee = calculateManagementFee(assumptions, managementFeeSettings);
    append("Свод", summaryRows(lines, assumptions, managementFeeSettings));
    append("Pre-opening", lines.filter((line) => line.budgetType === "Бюджет запуска").map((line) => toModelRow(line, accounts)));
    append("Операционный бюджет", lines.filter((line) => line.budgetType === "Операционный бюджет").map((line) => toModelRow(line, accounts)));
    append("ФОТ", lines.filter((line) => line.category === "ФОТ").map((line) => toModelRow(line, accounts)));
    append("Договоры", lines.filter((line) => line.category === "Договоры").map((line) => toModelRow(line, accounts)));
    append("Закупки", lines.filter((line) => line.budgetType === "OS&E / FF&E" || line.category.includes("Закуп")).map((line) => toModelRow(line, accounts)));
    append("Cash gap", cashGap.byMonth.map((row) => ({ "Месяц": formatDate(row.month), "Cash gap": row.amount })));
    append("Решения заказчика", lines.filter((line) => line.ownerDecisionRequired || line.paymentOwner === "Не определено").map((line) => toModelRow(line, accounts)));
    append("Маппинг статей", accounts.toSorted((a, b) => a.sortOrder - b.sortOrder).map(toAccountRow));
    append("Плата УК", managementFee.map((row) => ({ "Месяц": formatDate(row.periodMonth), "Выручка": row.totalRevenue, "GOP": row.gop, "Плата УК": row.fee })));
  }

  const output = XLSX.write(workbook, { bookType: "xlsx", type: "array" });
  downloadBlob(`budget-model-${new Date().toISOString().slice(0, 10)}.xlsx`, new Blob([output], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  }));
}

function toExportRow(line: BudgetLine) {
  return {
    "Период": formatDate(line.periodMonth),
    "Тип бюджета": line.budgetType,
    "Департамент": line.departmentName || "",
    "Аутлет": line.outletName || "",
    "Категория": line.category,
    "Статья": line.itemName,
    "Без налогов": line.amountWithoutTax,
    "Налоги": line.taxAmount,
    "С налогами": line.amountWithTax,
    "Источник оплаты": line.paymentOwner,
    "Статус": line.status,
    "Статья бюджета": line.budgetAccountId || "",
    "Версия бюджета": line.budgetVersionId || "",
    "Нужно решение заказчика / собственника": line.ownerDecisionRequired ? "Да" : "Нет",
    "Источник": line.sourceType || "",
    "Комментарий": line.comment || ""
  };
}

function toModelRow(line: BudgetLine, accounts: BudgetAccount[]) {
  const account = accounts.find((item) => item.id === line.budgetAccountId || item.code === line.budgetAccountId);
  return {
    "model_sheet_name": account?.modelSheetName || "",
    "model_row_label": account?.modelRowLabel || "",
    "account_code": account?.code || "",
    "account_name": account?.name || "",
    "period_month": line.periodMonth,
    "budget_type": line.budgetType,
    "department_name": line.departmentName || "",
    "outlet_name": line.outletName || "",
    "category": line.category,
    "item_name": line.itemName,
    "amount_without_tax": line.amountWithoutTax,
    "tax_amount": line.taxAmount,
    "amount_with_tax": line.amountWithTax,
    "payment_owner": line.paymentOwner,
    "status": line.status,
    "owner_decision_required": line.ownerDecisionRequired ? "Да" : "Нет",
    "comment": line.comment || ""
  };
}

function toAccountRow(account: BudgetAccount) {
  return {
    "Код": account.code,
    "Статья": account.name,
    "Родитель": account.parentCode || "",
    "Раздел": account.budgetSection,
    "Департамент": account.departmentName || "",
    "Pre-opening": account.isPreopening ? "Да" : "Нет",
    "Operational": account.isOperational ? "Да" : "Нет",
    "CapEx": account.isCapex ? "Да" : "Нет",
    "ФОТ": account.isPayroll ? "Да" : "Нет",
    "Выручка": account.isRevenue ? "Да" : "Нет",
    "Лист финмодели": account.modelSheetName || "",
    "Строка финмодели": account.modelRowLabel || ""
  };
}

function summaryRows(lines: BudgetLine[], assumptions: BudgetAssumption[], managementFeeSettings: ManagementFeeSettings) {
  const kpis = calculateBudgetKpis(lines);
  const cashGap = calculateCashGap(lines);
  return [
    { "Показатель": "Бюджет запуска", "Значение": kpis.preopeningTotal },
    { "Показатель": "ФОТ до открытия", "Значение": kpis.fotBeforeOpening },
    { "Показатель": "Операционный бюджет июль-декабрь", "Значение": kpis.operationalJulDec },
    { "Показатель": "Cash gap", "Значение": cashGap.total },
    { "Показатель": "Выручка июль-декабрь", "Значение": assumptions.reduce((total, item) => total + item.totalRevenue, 0) },
    { "Показатель": "GOP июль-декабрь", "Значение": assumptions.reduce((total, item) => total + item.gop, 0) },
    { "Показатель": "Плата УК", "Значение": calculateManagementFee(assumptions, managementFeeSettings).reduce((total, item) => total + item.fee, 0) }
  ];
}
