"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, DatabaseBackup, FileSpreadsheet, Handshake, MessageSquare, Save, WalletCards } from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { useStore } from "@/lib/store";
import { PAYMENT_OWNERS, type PropertySettings } from "@/lib/types";

const moduleOptions = ["Потребность запуска", "Бюджет запуска", "План персонала и ФОТ", "Совещание", "Окно заказчика", "Коммуникации"];

export function SetupProjectPage() {
  const router = useRouter();
  const { propertySettings, completeProjectSetup } = useStore();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<PropertySettings>(propertySettings);
  const [modules, setModules] = useState<string[]>(moduleOptions);

  const save = () => {
    completeProjectSetup({
      ...draft,
      setupCompleted: true,
      launchManager: draft.launchManagerName || draft.launchManager,
      realMode: true,
      demoSeedDisabled: true
    });
    router.push("/dashboard");
  };

  return (
    <>
      <PageHeader title="Настройка проекта запуска" description="Стартовый мастер собирает параметры объекта, сторон проекта, бюджета и рабочего пути руководителя открытия." />
      <div className="mb-5 flex flex-wrap gap-2">
        {[1, 2, 3, 4, 5].map((item) => (
          <button
            key={item}
            className={`rounded-md border px-3 py-2 text-sm font-semibold ${step === item ? "border-[#163126] bg-[#163126] text-white" : "border-[#d9ded6] bg-white text-[#1f2a24]"}`}
            onClick={() => setStep(item)}
          >
            Шаг {item}
          </button>
        ))}
      </div>

      <Card className="p-5">
        {step === 1 ? <ObjectStep draft={draft} setDraft={setDraft} /> : null}
        {step === 2 ? <PartiesStep draft={draft} setDraft={setDraft} /> : null}
        {step === 3 ? <BudgetStep draft={draft} setDraft={setDraft} /> : null}
        {step === 4 ? <ModulesStep modules={modules} setModules={setModules} /> : null}
        {step === 5 ? <StartActionsStep modules={modules} /> : null}

        <div className="mt-6 flex flex-wrap justify-between gap-2 border-t border-border pt-4">
          <Button variant="secondary" disabled={step === 1} onClick={() => setStep((current) => Math.max(current - 1, 1))}>Назад</Button>
          {step < 5 ? (
            <Button onClick={() => setStep((current) => Math.min(current + 1, 5))}>Далее<ArrowRight aria-hidden="true" /></Button>
          ) : (
            <Button onClick={save}><Save aria-hidden="true" />Завершить настройку проекта</Button>
          )}
        </div>
      </Card>
    </>
  );
}

function ObjectStep({ draft, setDraft }: { draft: PropertySettings; setDraft: (value: PropertySettings) => void }) {
  return (
    <div>
      <h3 className="text-xl font-semibold">Шаг 1. Объект</h3>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <Field label="Название объекта"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
        <Field label="Город"><input className={inputClass} value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} /></Field>
        <Field label="Тип объекта"><input className={inputClass} value={draft.propertyType} onChange={(event) => setDraft({ ...draft, propertyType: event.target.value })} /></Field>
        <Field label="Плановая дата открытия"><input className={inputClass} type="date" value={draft.plannedOpeningDate} onChange={(event) => setDraft({ ...draft, plannedOpeningDate: event.target.value })} /></Field>
        <Field label="Текущий статус"><input className={inputClass} value={draft.currentStatus} onChange={(event) => setDraft({ ...draft, currentStatus: event.target.value })} /></Field>
        <div className="lg:col-span-3"><Field label="Комментарий"><textarea className={textareaClass} value={draft.comment} onChange={(event) => setDraft({ ...draft, comment: event.target.value })} /></Field></div>
      </div>
    </div>
  );
}

function PartiesStep({ draft, setDraft }: { draft: PropertySettings; setDraft: (value: PropertySettings) => void }) {
  return (
    <div>
      <h3 className="text-xl font-semibold">Шаг 2. Стороны проекта</h3>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <Field label="Заказчик / собственник"><input className={inputClass} value={draft.ownerCustomer} onChange={(event) => setDraft({ ...draft, ownerCustomer: event.target.value })} /></Field>
        <Field label="Управляющая компания"><input className={inputClass} value={draft.managementCompany} onChange={(event) => setDraft({ ...draft, managementCompany: event.target.value })} /></Field>
        <Field label="Руководитель открытия"><input className={inputClass} value={draft.launchManagerName ?? draft.launchManager} onChange={(event) => setDraft({ ...draft, launchManagerName: event.target.value, launchManager: event.target.value })} /></Field>
        <Field label="Контакт заказчика"><input className={inputClass} value={draft.clientContactName ?? ""} onChange={(event) => setDraft({ ...draft, clientContactName: event.target.value })} /></Field>
        <Field label="Email заказчика"><input className={inputClass} value={draft.clientContactEmail ?? ""} onChange={(event) => setDraft({ ...draft, clientContactEmail: event.target.value })} /></Field>
        <Field label="Телефон заказчика"><input className={inputClass} value={draft.clientContactPhone ?? ""} onChange={(event) => setDraft({ ...draft, clientContactPhone: event.target.value })} /></Field>
        <Field label="Контакт УК"><input className={inputClass} value={draft.launchManagerName ?? ""} onChange={(event) => setDraft({ ...draft, launchManagerName: event.target.value })} /></Field>
        <Field label="Email УК"><input className={inputClass} value={draft.launchManagerEmail ?? ""} onChange={(event) => setDraft({ ...draft, launchManagerEmail: event.target.value })} /></Field>
      </div>
    </div>
  );
}

function BudgetStep({ draft, setDraft }: { draft: PropertySettings; setDraft: (value: PropertySettings) => void }) {
  return (
    <div>
      <h3 className="text-xl font-semibold">Шаг 3. Бюджетные параметры</h3>
      <div className="mt-4 grid gap-3 lg:grid-cols-3">
        <Field label="Дата начала pre-opening"><input className={inputClass} type="date" value={draft.preopeningStartDate ?? ""} onChange={(event) => setDraft({ ...draft, preopeningStartDate: event.target.value })} /></Field>
        <Field label="Дата открытия"><input className={inputClass} type="date" value={draft.plannedOpeningDate} onChange={(event) => setDraft({ ...draft, plannedOpeningDate: event.target.value })} /></Field>
        <Field label="Дата окончания первого операционного периода"><input className={inputClass} type="date" value={draft.operatingPeriodEndDate ?? ""} onChange={(event) => setDraft({ ...draft, operatingPeriodEndDate: event.target.value })} /></Field>
        <Field label="Валюта"><input className={inputClass} value="RUB / ₽" readOnly /></Field>
        <Field label="Налог на ФОТ %"><input className={inputClass} type="number" value={draft.defaultPayrollTaxRate ?? 30.2} onChange={(event) => setDraft({ ...draft, defaultPayrollTaxRate: Number(event.target.value) })} /></Field>
        <Field label="Кто оплачивает pre-opening по умолчанию">
          <select className={inputClass} value={draft.defaultPreopeningPaymentOwner ?? "Собственник"} onChange={(event) => setDraft({ ...draft, defaultPreopeningPaymentOwner: event.target.value })}>
            {PAYMENT_OWNERS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
        <Field label="Кто оплачивает операционные расходы по умолчанию">
          <select className={inputClass} value={draft.defaultOperationalPaymentOwner ?? "Объект"} onChange={(event) => setDraft({ ...draft, defaultOperationalPaymentOwner: event.target.value })}>
            {PAYMENT_OWNERS.map((item) => <option key={item}>{item}</option>)}
          </select>
        </Field>
      </div>
    </div>
  );
}

function ModulesStep({ modules, setModules }: { modules: string[]; setModules: (value: string[]) => void }) {
  return (
    <div>
      <h3 className="text-xl font-semibold">Шаг 4. Рабочие модули</h3>
      <p className="mt-2 text-sm text-muted">Выберите рабочие разделы, которые будут использоваться в запуске. В MVP это влияет на подсказки следующего шага.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {moduleOptions.map((item) => (
          <label key={item} className="flex items-center gap-3 rounded-md border border-border bg-white p-3 text-sm font-medium">
            <input
              type="checkbox"
              checked={modules.includes(item)}
              onChange={(event) => setModules(event.target.checked ? [...modules, item] : modules.filter((module) => module !== item))}
            />
            {item}
          </label>
        ))}
      </div>
    </div>
  );
}

function StartActionsStep({ modules }: { modules: string[] }) {
  const actions = [
    { title: "Импортировать потребность запуска", description: "Загрузить XLSX и нормализовать потребность.", href: "/launch-needs/import", icon: FileSpreadsheet },
    { title: "Создать бюджетную строку", description: "Зафиксировать первую строку бюджета запуска.", href: "/budget/lines/new", icon: WalletCards },
    { title: "Создать первое совещание", description: "Добавить повестку и сформировать протокол.", href: "/meeting", icon: MessageSquare },
    { title: "Открыть окно заказчика", description: "Проверить внешний контур решений и оплат.", href: "/client-portal", icon: Handshake },
    { title: "Сделать backup", description: "Сохранить JSON перед боевой работой.", href: "/backup", icon: DatabaseBackup }
  ];
  return (
    <div>
      <h3 className="text-xl font-semibold">Шаг 5. Стартовые действия</h3>
      <p className="mt-2 text-sm text-muted">После завершения настройки dashboard покажет эти действия как рабочий путь руководителя открытия.</p>
      <div className="mt-4 grid gap-3 lg:grid-cols-2">
        {actions.map(({ title, description, href, icon: Icon }) => (
          <Link
            key={title}
            href={href}
            aria-label={`${title}: перейти в раздел`}
            className="group cursor-pointer rounded-md border border-border bg-white p-4 transition hover:-translate-y-0.5 hover:bg-[#f4f1e8] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-md bg-accent-soft text-primary"><Icon aria-hidden="true" /></div>
              <div>
                <p className="font-semibold">{title}</p>
                <p className="mt-1 text-sm text-muted">{description}</p>
                <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary">
                  Открыть <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {modules.map((item) => <Badge key={item} tone="success">{item}</Badge>)}
      </div>
    </div>
  );
}
