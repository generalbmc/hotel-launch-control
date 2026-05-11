"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Building2, Menu } from "lucide-react";
import { navigation } from "@/lib/navigation";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const activeNavClass = "border-[#efe4c8] bg-[#efe4c8] text-[#163126] font-semibold shadow-sm";
const inactiveNavClass = "border-transparent text-white/78 hover:bg-white/10 hover:text-white";
const activeMobileNavClass = "border-[#163126] bg-[#163126] text-white font-semibold shadow-sm";
const inactiveMobileNavClass = "border-[#d9ded6] bg-white text-[#1f2a24] hover:bg-[#f4f1e8]";

function isMainNavActive(pathname: string, href: string) {
  if (href === "/budget/launch-summary") {
    return pathname === "/budget" ||
      pathname.startsWith("/budget/launch-summary") ||
      pathname.startsWith("/budget/preopening") ||
      pathname.startsWith("/budget/operational") ||
      pathname.startsWith("/budget/lines") ||
      pathname.startsWith("/budget/cash-gap") ||
      pathname.startsWith("/budget/owner-decisions") ||
      pathname.startsWith("/budget/export-model");
  }

  if (href === "/meeting") {
    return pathname === "/meeting" || pathname.startsWith("/meeting-minutes") || pathname.startsWith("/go-no-go");
  }

  if (href === "/owner-package") {
    return pathname === "/owner-package" || pathname.startsWith("/memos") || pathname.startsWith("/reports") || pathname.startsWith("/launch-map") || pathname.startsWith("/budget/package");
  }

  if (href === "/settings/property") {
    return pathname === "/settings" || pathname.startsWith("/settings") || pathname.startsWith("/budget/settings") || pathname.startsWith("/budget/chart-of-accounts") || pathname.startsWith("/budget/versions") || pathname.startsWith("/budget/scenarios") || pathname.startsWith("/budget/management-fee") || pathname.startsWith("/budget/winter-mode");
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { propertySettings, brandSettings } = useStore();

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[232px_1fr]">
      <aside className="hidden border-r border-border bg-[#18231f] text-white lg:block">
        <div className="sticky top-0 flex h-screen flex-col">
          <div className="border-b border-white/10 p-4">
            <div className="flex items-center gap-3">
              <div className="flex size-9 items-center justify-center rounded-md bg-accent text-[#18231f]">
                <Building2 aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-white/62">{propertySettings.realMode ? brandSettings.companyName : "MVP"}</p>
                <h1 className="text-sm font-semibold leading-tight">{propertySettings.realMode ? propertySettings.name : "Штаб запуска отеля"}</h1>
              </div>
            </div>
          </div>
          <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto p-2">
            {navigation.map((item) => {
              const active = isMainNavActive(pathname, item.href);
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2 rounded-md border px-2.5 py-2 text-sm leading-none transition",
                    active ? activeNavClass : inactiveNavClass
                  )}
                >
                  <Icon className="size-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
          {!propertySettings.realMode ? (
            <div className="border-t border-white/10 p-3 text-xs text-white/62">
              Демо-объект: Курортный отель, Судак
            </div>
          ) : null}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-10 border-b border-border bg-surface/92 backdrop-blur lg:hidden">
          <div className="flex items-center justify-between px-3 py-2.5">
            <Link href="/dashboard" className="flex items-center gap-2 font-semibold">
              <Building2 aria-hidden="true" />
              <span>Штаб запуска</span>
            </Link>
            <Menu aria-hidden="true" />
          </div>
          <nav className="flex max-h-24 gap-2 overflow-x-auto px-3 pb-2">
            {navigation.map((item) => {
              const active = isMainNavActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "shrink-0 rounded-md border px-2.5 py-1.5 text-sm transition",
                    active ? activeMobileNavClass : inactiveMobileNavClass
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </header>

        <main className="min-w-0 flex-1 px-3 py-4 sm:px-5 lg:px-6 lg:py-6">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
