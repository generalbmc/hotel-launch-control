import type { BrandSettings, PropertySettings } from "@/lib/types";

export const seedPropertySettings: PropertySettings = {
  name: "Курортный отель, Судак",
  city: "Судак",
  propertyType: "Курортный отель",
  plannedOpeningDate: "2026-07-01",
  ownerCustomer: "Заказчик / собственник проекта",
  managementCompany: "UPRO GROUP",
  launchManager: "Руководитель штаба запуска",
  currentStatus: "Открытие под риском",
  comment: "Демо-объект для пилотного запуска приложения.",
  realMode: false,
  demoSeedDisabled: false,
  setupCompleted: false,
  preopeningStartDate: "2026-05-01",
  operatingPeriodEndDate: "2026-12-31",
  defaultPayrollTaxRate: 30.2,
  defaultPreopeningPaymentOwner: "Собственник",
  defaultOperationalPaymentOwner: "Объект",
  clientContactName: "Контакт заказчика",
  clientContactEmail: "",
  clientContactPhone: "",
  launchManagerName: "Руководитель штаба запуска",
  launchManagerEmail: ""
};

export const seedBrandSettings: BrandSettings = {
  companyName: "UPRO GROUP",
  logoTextOrUrl: "UPRO GROUP",
  contactPerson: "Ответственный представитель UPRO GROUP",
  position: "Управляющая компания",
  email: "office@upro.group",
  phone: "+7",
  documentSignature: "Подготовлено UPRO GROUP",
  primaryColor: "#1f6b50"
};
