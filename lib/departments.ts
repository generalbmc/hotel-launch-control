import type { DepartmentReadiness, LaunchEntity, MemoType, RiskLevel } from "@/lib/types";

export type DepartmentStatus = "Готово" | "Под риском" | "Не готово" | "Критическая неготовность";

export type DepartmentReadinessView = DepartmentReadiness & {
  name: string;
  people: number;
  standards: number;
  equipment: number;
  contracts: number;
  training: number;
  documents: number;
  finalReadiness: number;
  departmentStatus: DepartmentStatus;
};

const departmentNameAliases: Record<string, string> = {
  "Front Office": "Служба приёма и размещения",
  "Служба размещения": "Служба приёма и размещения",
  Housekeeping: "Служба уборки номерного фонда",
  "F&B": "Служба питания",
  Engineering: "Инженерная служба",
  "Техническая служба": "Инженерная служба",
  SPA: "SPA и wellness",
  Security: "Служба безопасности",
  Безопасность: "Служба безопасности",
  "Охрана и безопасность": "Служба безопасности",
  "Beach / Recreation": "Пляж и досуг",
  "Пляж и безопасность": "Пляж и досуг",
  "Пляж и бассейны": "Пляж и досуг"
};

const memoTypeByDepartmentName: Record<string, MemoType> = {
  "Служба уборки номерного фонда": "О неготовности службы",
  "Служба приёма и размещения": "О неготовности службы",
  "Инженерная служба": "О критическом блокере открытия",
  "Служба питания": "О неготовности службы",
  "Ресторан и бары": "О неготовности службы",
  Кухня: "О неготовности службы",
  "Пляж и досуг": "О риске безопасности гостей",
  "Пляж и бассейны": "О риске безопасности гостей",
  "Детский клуб / анимация": "О риске безопасности гостей",
  "Служба безопасности": "О риске безопасности гостей",
  "Охрана и безопасность": "О риске безопасности гостей",
  "IT и кассовые системы": "О критическом блокере открытия",
  "Продажи и бронирования": "О риске продаж / бронирований",
  "Закупки и склад": "О бюджетном изменении",
  "HR / персонал": "О необходимости решения собственника"
};

export function normalizeDepartmentName(name: string) {
  return departmentNameAliases[name] ?? name;
}

export function toDepartmentReadinessView(item: DepartmentReadiness): DepartmentReadinessView {
  const fallback = item.readiness;
  const people = item.people ?? fallback;
  const standards = item.standards ?? fallback;
  const equipment = item.equipment ?? fallback;
  const contracts = item.contracts ?? fallback;
  const training = item.training ?? fallback;
  const documents = item.documents ?? fallback;
  const finalReadiness = Math.round((people + standards + equipment + contracts + training + documents) / 6);

  return {
    ...item,
    name: normalizeDepartmentName(item.name),
    people,
    standards,
    equipment,
    contracts,
    training,
    documents,
    finalReadiness,
    departmentStatus: getDepartmentStatus({ people, equipment, documents, finalReadiness })
  };
}

export function getDepartmentStatus({
  people,
  equipment,
  documents,
  finalReadiness
}: {
  people: number;
  equipment: number;
  documents: number;
  finalReadiness: number;
}): DepartmentStatus {
  if (documents < 50 || equipment < 50 || people < 50) {
    return "Критическая неготовность";
  }

  if (finalReadiness >= 80) {
    return "Готово";
  }

  if (finalReadiness >= 60) {
    return "Под риском";
  }

  return "Не готово";
}

export function riskLevelByDepartmentStatus(status: DepartmentStatus): RiskLevel {
  if (status === "Критическая неготовность") {
    return "Критический";
  }

  if (status === "Не готово") {
    return "Высокий";
  }

  if (status === "Под риском") {
    return "Средний";
  }

  return "Низкий";
}

export function getMemoTypeForDepartment(departmentName: string): MemoType {
  return memoTypeByDepartmentName[normalizeDepartmentName(departmentName)] ?? "О неготовности службы";
}

export function getDepartmentWeakZones(row: Pick<DepartmentReadinessView, "people" | "standards" | "equipment" | "contracts" | "training" | "documents">) {
  return [
    { label: "Люди", value: row.people, action: "закрыть разрыв по численности и подтвердить график выхода персонала" },
    { label: "Стандарты", value: row.standards, action: "утвердить стандарты работы службы и критерии приёмки" },
    { label: "Оборудование", value: row.equipment, action: "закрыть поставку, монтаж или настройку оборудования" },
    { label: "Договоры", value: row.contracts, action: "подписать договоры и закрепить SLA / ответственность" },
    { label: "Обучение", value: row.training, action: "завершить обучение и контрольные проверки смен" },
    { label: "Документы", value: row.documents, action: "собрать и утвердить обязательные документы службы" }
  ].filter((zone) => zone.value < 70);
}

export function matchesDepartmentEntity(entity: LaunchEntity, departmentName: string) {
  const normalizedDepartment = normalizeForCompare(departmentName);
  const entityDepartment = entity.departmentName ? normalizeForCompare(normalizeDepartmentName(entity.departmentName)) : "";

  if (entityDepartment && entityDepartment === normalizedDepartment) {
    return true;
  }

  if (entity.section !== "Готовность служб") {
    return false;
  }

  return normalizeForCompare(`${entity.title} ${entity.description}`).includes(normalizedDepartment);
}

function normalizeForCompare(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
