"use client";

import { PageHeader } from "@/components/page-header";
import { SettingsSectionTabs } from "@/components/section-tabs";
import { Badge, Card } from "@/components/ui";
import { MEMO_TYPES, ROLES, STATUSES } from "@/lib/types";

export function SettingsPageContent() {
  return (
    <>
      <PageHeader
        title="Настройки"
        description="Базовые справочники MVP: роли, статусы и типы служебных записок."
      />
      <SettingsSectionTabs />

      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="p-5">
          <h3 className="text-lg font-semibold">Роли</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {ROLES.map((role) => (
              <Badge key={role}>{role}</Badge>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-lg font-semibold">Статусы</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {STATUSES.map((status) => (
              <Badge key={status}>{status}</Badge>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="text-lg font-semibold">Типы служебных записок</h3>
          <div className="mt-4 flex flex-wrap gap-2">
            {MEMO_TYPES.map((type) => (
              <Badge key={type}>{type}</Badge>
            ))}
          </div>
        </Card>
      </div>

      <Card className="mt-6 p-5">
        <h3 className="text-lg font-semibold">Подключение Supabase</h3>
        <p className="mt-2 max-w-4xl text-sm leading-6 text-muted">
          В MVP интерфейс работает с демо-хранилищем браузера. Для подключения PostgreSQL примените SQL из папки supabase,
          добавьте переменные NEXT_PUBLIC_SUPABASE_URL и NEXT_PUBLIC_SUPABASE_ANON_KEY, затем замените слой store на запросы Supabase.
        </p>
      </Card>
    </>
  );
}
