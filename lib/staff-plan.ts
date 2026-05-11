import type { NewOutletInput, NewStaffPlanPositionInput, Outlet, StaffPlanPosition } from "@/lib/types";

export const schedulePatterns = ["5/2", "2/2 день", "2/2 ночь", "сутки через трое", "1/2", "1/3", "6/1", "почасовой", "сезонный", "по загрузке"];
export const employmentTypes = ["штат", "сезонный", "аутсорсинг", "подряд", "подработка"];
export const outletTypes = ["Ресторан", "Бар", "Кухня", "Room service", "Банкет", "SPA", "Пляж", "Front Office", "Housekeeping", "Engineering", "Security"];

const now = "2026-05-10T09:00:00.000Z";

export const seedOutlets: Outlet[] = [
  outlet("front-office", "Служба приёма и размещения", "Ресепшн", "Front Office", "2026-06-01", "24/7"),
  outlet("lobby-bar", "Служба питания", "Лобби-бар", "Бар", "2026-06-01", "10:00-23:00"),
  outlet("main-restaurant", "Служба питания", "Основной ресторан", "Ресторан", "2026-06-01", "07:00-23:00"),
  outlet("hk", "Служба уборки номерного фонда", "Номерной фонд", "Housekeeping", "2026-05-25", "08:00-20:00"),
  outlet("engineering", "Инженерная служба", "Дежурная инженерная смена", "Engineering", "2026-05-20", "24/7"),
  outlet("security", "Служба безопасности", "Посты безопасности", "Security", "2026-05-20", "24/7")
];

export const seedStaffPlanPositions: StaffPlanPosition[] = [
  position("fo-admin", "Служба приёма и размещения", "front-office", "Администратор ресепшн", "2/2 день", 2, 1, 8, 75000, "2026-05-20", "В работе"),
  position("fo-night", "Служба приёма и размещения", "front-office", "Ночной администратор", "2/2 ночь", 1, 1, 4, 82000, "2026-05-22", "В работе"),
  position("lobby-barman", "Служба питания", "lobby-bar", "Бармен лобби-бара", "сутки через трое", 1, 1, 4, 78000, "2026-05-25", "Критическая вакансия"),
  position("restaurant-waiter", "Служба питания", "main-restaurant", "Официант ресторана", "2/2 день", 6, 1, 12, 62000, "2026-05-25", "В работе"),
  position("hot-cook", "Служба питания", "main-restaurant", "Повар горячего цеха", "2/2 день", 2, 1, 4, 95000, "2026-05-22", "Критическая вакансия"),
  position("maid", "Служба уборки номерного фонда", "hk", "Горничная", "2/2 день", 10, 1, 20, 58000, "2026-05-18", "В работе"),
  position("hk-supervisor", "Служба уборки номерного фонда", "hk", "Супервайзер HK", "2/2 день", 1, 1, 2, 82000, "2026-05-18", "В работе"),
  position("engineer-duty", "Инженерная служба", "engineering", "Инженер дежурный", "сутки через трое", 1, 1, 4, 90000, "2026-05-15", "В работе"),
  position("security", "Служба безопасности", "security", "Охранник", "сутки через трое", 2, 1, 8, 65000, "2026-05-15", "В работе")
];

export const staffPositionTemplates: NewStaffPlanPositionInput[] = seedStaffPlanPositions.map((item) => ({
  departmentName: item.departmentName,
  outletId: item.outletId,
  positionName: item.positionName,
  shiftType: item.shiftType,
  postsPerShift: item.postsPerShift,
  shiftsPerDay: item.shiftsPerDay,
  schedulePattern: item.schedulePattern,
  plannedHeadcount: item.plannedHeadcount,
  monthlySalary: item.monthlySalary,
  shiftRate: item.shiftRate,
  taxRate: item.taxRate,
  startDate: item.startDate,
  endDate: item.endDate,
  employmentType: item.employmentType,
  status: item.status,
  comment: item.comment
}));

export function calculateStaffPlanKpis(positions: StaffPlanPosition[]) {
  const currentMonth = new Date().getMonth();
  const openingDate = new Date("2026-06-01");
  const currentMonthFot = positions.reduce((sum, item) => sum + calculateMonthlyFot(item, currentMonth), 0);
  const currentMonthTax = positions.reduce((sum, item) => sum + calculateMonthlyTax(item, currentMonth), 0);
  const fotBeforeOpening = positions.reduce((sum, item) => {
    return sum + months2026
      .filter((month) => new Date(2026, month.index, 1) < openingDate)
      .reduce((monthSum, month) => monthSum + calculateMonthlyTotal(item, month.index), 0);
  }, 0);

  return {
    totalPositions: positions.length,
    totalHeadcount: positions.reduce((sum, item) => sum + item.plannedHeadcount, 0),
    monthlyFot: currentMonthFot,
    monthlyTaxes: currentMonthTax,
    monthlyTotal: currentMonthFot + currentMonthTax,
    fotBeforeOpening,
    criticalVacancies: positions.filter((item) => item.status === "Критическая вакансия").length,
    startsThisMonth: positions.filter((item) => item.startDate && new Date(item.startDate).getMonth() === currentMonth).length
  };
}

export const months2026 = [
  "Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль", "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"
].map((name, index) => ({ name, index }));

export function calculateMonthRows(positions: StaffPlanPosition[]) {
  return months2026.map((month) => {
    const fot = positions.reduce((sum, item) => sum + calculateMonthlyFot(item, month.index), 0);
    const taxes = positions.reduce((sum, item) => sum + calculateMonthlyTax(item, month.index), 0);
    const headcount = positions.reduce((sum, item) => sum + (isPositionActiveInMonth(item, month.index) ? item.plannedHeadcount : 0), 0);

    return { ...month, fot, taxes, total: fot + taxes, headcount };
  });
}

export function calculateMonthlyTotal(position: StaffPlanPosition, monthIndex: number) {
  return calculateMonthlyFot(position, monthIndex) + calculateMonthlyTax(position, monthIndex);
}

export function calculateMonthlyFot(position: StaffPlanPosition, monthIndex: number) {
  const ratio = monthRatio(position, monthIndex);
  return position.monthlySalary * position.plannedHeadcount * ratio;
}

export function calculateMonthlyTax(position: StaffPlanPosition, monthIndex: number) {
  return calculateMonthlyFot(position, monthIndex) * (position.taxRate / 100);
}

export function money(value: number) {
  return new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(Math.round(value)) + " ₽";
}

function outlet(id: string, departmentName: string, name: string, outletType: string, openingDate: string, operatingHours: string): Outlet {
  return { id, propertyId: "demo-sudak", departmentName, name, outletType, openingDate, operatingHours, status: "В работе", comment: "", createdAt: now, updatedAt: now };
}

function position(id: string, departmentName: string, outletId: string, positionName: string, schedulePattern: string, postsPerShift: number, shiftsPerDay: number, plannedHeadcount: number, monthlySalary: number, startDate: string, status: string): StaffPlanPosition {
  return {
    id,
    propertyId: "demo-sudak",
    departmentName,
    outletId,
    positionName,
    shiftType: schedulePattern,
    postsPerShift,
    shiftsPerDay,
    schedulePattern,
    plannedHeadcount,
    monthlySalary,
    shiftRate: null,
    taxRate: 30.2,
    startDate,
    endDate: null,
    employmentType: "штат",
    status,
    comment: "",
    createdAt: now,
    updatedAt: now
  };
}

function isPositionActiveInMonth(position: StaffPlanPosition, monthIndex: number) {
  return monthRatio(position, monthIndex) > 0;
}

function monthRatio(position: StaffPlanPosition, monthIndex: number) {
  if (!position.startDate) {
    return 1;
  }

  const monthStart = new Date(2026, monthIndex, 1);
  const monthEnd = new Date(2026, monthIndex + 1, 0);
  const startDate = new Date(position.startDate);
  const endDate = position.endDate ? new Date(position.endDate) : monthEnd;
  if (endDate < monthStart || startDate > monthEnd) {
    return 0;
  }

  const activeStart = startDate > monthStart ? startDate : monthStart;
  const activeEnd = endDate < monthEnd ? endDate : monthEnd;
  return (activeEnd.getDate() - activeStart.getDate() + 1) / monthEnd.getDate();
}

export function outletInput(input: NewOutletInput, timestamp: string): Outlet {
  return { id: `outlet-${crypto.randomUUID()}`, propertyId: "demo-sudak", createdAt: timestamp, updatedAt: timestamp, ...input };
}

export function staffPositionInput(input: NewStaffPlanPositionInput, timestamp: string): StaffPlanPosition {
  return { id: `staff-plan-${crypto.randomUUID()}`, propertyId: "demo-sudak", createdAt: timestamp, updatedAt: timestamp, ...input };
}
