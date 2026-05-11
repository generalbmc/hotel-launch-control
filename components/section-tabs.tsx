"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type SectionTab = {
  href: string;
  label: string;
  match?: string[];
};

export const activeTabClass = "border-[#163126] bg-[#163126] text-white font-semibold shadow-sm";
export const inactiveTabClass = "border-[#d9ded6] bg-white text-[#1f2a24] hover:bg-[#f4f1e8] hover:text-[#163126]";

function isTabActive(pathname: string, tab: SectionTab) {
  return pathname === tab.href || pathname.startsWith(`${tab.href}/`) || (tab.match ?? []).some((path) => pathname === path);
}

function SectionTabs({ tabs, label }: { tabs: SectionTab[]; label: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label={label} className="mb-5 overflow-x-auto rounded-md border border-[#d9ded6] bg-[#f7f5ef] p-1">
      <div className="flex min-w-max gap-1">
        {tabs.map((tab) => {
          const active = isTabActive(pathname, tab);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "rounded-md border px-3 py-2 text-sm transition whitespace-nowrap",
                active ? activeTabClass : inactiveTabClass
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function BudgetSectionTabs() {
  return (
    <SectionTabs
      label="Раздел бюджета запуска"
      tabs={[
        { href: "/budget/launch-summary", label: "Свод", match: ["/budget"] },
        { href: "/budget/preopening", label: "Бюджет запуска" },
        { href: "/budget/operational", label: "Операционный бюджет" },
        { href: "/budget/lines", label: "Бюджетные строки" },
        { href: "/budget/cash-gap", label: "Потребность в финансировании" },
        { href: "/budget/export-model", label: "Экспорт в финмодель" }
      ]}
    />
  );
}

export function SettingsSectionTabs() {
  return (
    <SectionTabs
      label="Раздел настроек"
      tabs={[
        { href: "/settings/property", label: "Объект", match: ["/settings"] },
        { href: "/settings/brand", label: "Бренд" },
        { href: "/budget/settings", label: "Настройки бюджета" },
        { href: "/budget/chart-of-accounts", label: "Статьи бюджета" },
        { href: "/budget/versions", label: "Версии бюджета" },
        { href: "/budget/scenarios", label: "Сценарии бюджета" },
        { href: "/budget/management-fee", label: "Плата УК" },
        { href: "/budget/winter-mode", label: "Зимний режим" }
      ]}
    />
  );
}

export function LaunchNeedsSectionTabs() {
  return (
    <SectionTabs
      label="Раздел потребности запуска"
      tabs={[
        { href: "/launch-needs", label: "Список потребностей" },
        { href: "/launch-needs/import", label: "Импорт" }
      ]}
    />
  );
}

export function OwnerPackageSectionTabs() {
  return (
    <SectionTabs
      label="Раздел пакета руководителя открытия"
      tabs={[
        { href: "/owner-package", label: "Пакет руководителя открытия" },
        { href: "/memos", label: "Служебные записки" },
        { href: "/reports", label: "Отчёты", match: ["/reports/weekly-owner-report"] },
        { href: "/launch-map", label: "Карта запуска" },
        { href: "/budget/package", label: "Бюджетный пакет" }
      ]}
    />
  );
}

export function MeetingSectionTabs() {
  return (
    <SectionTabs
      label="Раздел совещания"
      tabs={[
        { href: "/meeting", label: "Экран совещания" },
        { href: "/meeting-minutes", label: "Протоколы" },
        { href: "/go-no-go", label: "Go/No-Go" }
      ]}
    />
  );
}
