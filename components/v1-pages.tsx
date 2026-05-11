"use client";

import Link from "next/link";
import { Download, Save, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { OwnerPackageSectionTabs, SettingsSectionTabs } from "@/components/section-tabs";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { calculateBudgetKpis, calculateCashGap, getAllBudgetLines, money } from "@/lib/budget";
import { toDepartmentReadinessView } from "@/lib/departments";
import { downloadBlob, downloadDocx, ownerPackageToDocxParagraphs } from "@/lib/export-docx";
import { calculateLaunchNeedKpis } from "@/lib/launch-needs";
import { useReadonlyMode } from "@/lib/readonly";
import { useStore } from "@/lib/store";
import { BUDGET_TYPES, LAUNCH_NEED_STATUSES, PAYMENT_OWNERS, type BrandSettings, type LaunchNeed, type PropertySettings } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export function PropertySettingsPage() {
  const { propertySettings, updatePropertySettings, enableRealMode } = useStore();
  const [draft, setDraft] = useState<PropertySettings>(propertySettings);
  const [message, setMessage] = useState("");
  const save = () => {
    updatePropertySettings(draft);
    setMessage("Настройки объекта сохранены.");
  };

  return (
    <>
      <PageHeader title="Настройки объекта" description="Боевые параметры объекта, которые используются в интерфейсе и документах." />
      <SettingsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Field label="Название объекта"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
          <Field label="Город"><input className={inputClass} value={draft.city} onChange={(event) => setDraft({ ...draft, city: event.target.value })} /></Field>
          <Field label="Тип объекта"><input className={inputClass} value={draft.propertyType} onChange={(event) => setDraft({ ...draft, propertyType: event.target.value })} /></Field>
          <Field label="Плановая дата открытия"><input className={inputClass} type="date" value={draft.plannedOpeningDate} onChange={(event) => setDraft({ ...draft, plannedOpeningDate: event.target.value })} /></Field>
          <Field label="Заказчик / собственник"><input className={inputClass} value={draft.ownerCustomer} onChange={(event) => setDraft({ ...draft, ownerCustomer: event.target.value })} /></Field>
          <Field label="Управляющая компания"><input className={inputClass} value={draft.managementCompany} onChange={(event) => setDraft({ ...draft, managementCompany: event.target.value })} /></Field>
          <Field label="Ответственный за штаб"><input className={inputClass} value={draft.launchManager} onChange={(event) => setDraft({ ...draft, launchManager: event.target.value })} /></Field>
          <Field label="Текущий статус"><input className={inputClass} value={draft.currentStatus} onChange={(event) => setDraft({ ...draft, currentStatus: event.target.value })} /></Field>
          <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" checked={draft.realMode} onChange={(event) => setDraft({ ...draft, realMode: event.target.checked })} />Режим реального объекта</label>
          <Field label="Начало pre-opening"><input className={inputClass} type="date" value={draft.preopeningStartDate ?? ""} onChange={(event) => setDraft({ ...draft, preopeningStartDate: event.target.value })} /></Field>
          <Field label="Конец первого операционного периода"><input className={inputClass} type="date" value={draft.operatingPeriodEndDate ?? ""} onChange={(event) => setDraft({ ...draft, operatingPeriodEndDate: event.target.value })} /></Field>
          <Field label="Налог на ФОТ %"><input className={inputClass} type="number" value={draft.defaultPayrollTaxRate ?? 30.2} onChange={(event) => setDraft({ ...draft, defaultPayrollTaxRate: Number(event.target.value) })} /></Field>
          <Field label="Контакт заказчика"><input className={inputClass} value={draft.clientContactName ?? ""} onChange={(event) => setDraft({ ...draft, clientContactName: event.target.value })} /></Field>
          <Field label="Email заказчика"><input className={inputClass} value={draft.clientContactEmail ?? ""} onChange={(event) => setDraft({ ...draft, clientContactEmail: event.target.value })} /></Field>
          <Field label="Телефон заказчика"><input className={inputClass} value={draft.clientContactPhone ?? ""} onChange={(event) => setDraft({ ...draft, clientContactPhone: event.target.value })} /></Field>
          <Field label="Руководитель открытия"><input className={inputClass} value={draft.launchManagerName ?? ""} onChange={(event) => setDraft({ ...draft, launchManagerName: event.target.value })} /></Field>
          <Field label="Email руководителя открытия"><input className={inputClass} value={draft.launchManagerEmail ?? ""} onChange={(event) => setDraft({ ...draft, launchManagerEmail: event.target.value })} /></Field>
          <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" checked={draft.setupCompleted ?? false} onChange={(event) => setDraft({ ...draft, setupCompleted: event.target.checked })} />Настройка проекта завершена</label>
          <div className="lg:col-span-3"><Field label="Комментарий"><textarea className={textareaClass} value={draft.comment} onChange={(event) => setDraft({ ...draft, comment: event.target.value })} /></Field></div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={save}><Save aria-hidden="true" />Сохранить</Button>
          <Button variant="secondary" onClick={() => {
            if (!window.confirm("Перейти в режим реального объекта и удалить демо-данные рабочих разделов?")) return;
            enableRealMode(false);
            setDraft({ ...draft, realMode: true, demoSeedDisabled: true });
            setMessage("Режим реального объекта включён, demo seed отключён.");
          }}>Перейти в режим реального объекта</Button>
          <Button variant="danger" onClick={() => {
            if (!window.confirm("Перейти в режим реального объекта и очистить демо-данные?")) return;
            enableRealMode(true);
            setDraft({ ...draft, realMode: true, demoSeedDisabled: true, comment: "" });
            setMessage("Режим реального объекта включён, демо-данные очищены.");
          }}>Перейти и очистить демо-данные</Button>
        </div>
      </Card>
    </>
  );
}

export function BrandSettingsPage() {
  const { brandSettings, updateBrandSettings } = useStore();
  const [draft, setDraft] = useState<BrandSettings>(brandSettings);
  const [message, setMessage] = useState("");
  const save = () => {
    updateBrandSettings(draft);
    setMessage("Настройки бренда сохранены.");
  };

  return (
    <>
      <PageHeader title="Настройки бренда" description="Текстовые параметры бренда для документов и управленческих пакетов." />
      <SettingsSectionTabs />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="p-4">
        <div className="grid gap-3 lg:grid-cols-3">
          <Field label="Название компании"><input className={inputClass} value={draft.companyName} onChange={(event) => setDraft({ ...draft, companyName: event.target.value })} /></Field>
          <Field label="Логотип текстом или URL"><input className={inputClass} value={draft.logoTextOrUrl} onChange={(event) => setDraft({ ...draft, logoTextOrUrl: event.target.value })} /></Field>
          <Field label="Контактное лицо"><input className={inputClass} value={draft.contactPerson} onChange={(event) => setDraft({ ...draft, contactPerson: event.target.value })} /></Field>
          <Field label="Должность"><input className={inputClass} value={draft.position} onChange={(event) => setDraft({ ...draft, position: event.target.value })} /></Field>
          <Field label="Email"><input className={inputClass} value={draft.email} onChange={(event) => setDraft({ ...draft, email: event.target.value })} /></Field>
          <Field label="Телефон"><input className={inputClass} value={draft.phone} onChange={(event) => setDraft({ ...draft, phone: event.target.value })} /></Field>
          <Field label="Основной цвет"><input className={inputClass} value={draft.primaryColor} onChange={(event) => setDraft({ ...draft, primaryColor: event.target.value })} /></Field>
          <div className="lg:col-span-2"><Field label="Подпись в документах"><input className={inputClass} value={draft.documentSignature} onChange={(event) => setDraft({ ...draft, documentSignature: event.target.value })} /></Field></div>
        </div>
        <div className="mt-4"><Button onClick={save}><Save aria-hidden="true" />Сохранить</Button></div>
      </Card>
    </>
  );
}

export function DataHealthPage() {
  const { launchNeeds, budgetLines, staffPlanPositions, outlets, entities, memos, actions, updateLaunchNeed } = useStore();
  const allBudgetLines = getAllBudgetLines(budgetLines, staffPlanPositions, outlets);
  const groups = getDataHealthGroups({ launchNeeds, budgetLines: allBudgetLines, entities, memos, actions });
  const healthStatus = groups.criticalErrors > 0
    ? "Есть критические ошибки"
    : groups.warningCount > 0
      ? "Есть предупреждения"
      : "Данные готовы к отчёту";
  const [bulkPaymentOwner, setBulkPaymentOwner] = useState("Собственник");
  const [bulkMonth, setBulkMonth] = useState("2026-06-01");
  const [bulkBudgetType, setBulkBudgetType] = useState("Бюджет запуска");
  const [bulkStatus, setBulkStatus] = useState("На согласовании");
  const [message, setMessage] = useState("");
  const needProblemIds = new Set([
    ...groups.needsWithoutPayment.map((item) => item.id),
    ...groups.needsWithoutMonth.map((item) => item.id),
    ...groups.needsWithoutBudgetType.map((item) => item.id)
  ]);
  const affectedNeeds = launchNeeds.filter((item) => needProblemIds.has(item.id));
  const applyNeeds = (patch: Partial<LaunchNeed>) => {
    affectedNeeds.forEach((item) => updateLaunchNeed(item.id, patch));
    setMessage(`Обновлено проблемных потребностей: ${affectedNeeds.length}.`);
  };

  return (
    <>
      <PageHeader title="Качество данных" description="Контроль полноты данных перед использованием на реальном объекте и передачей заказчику / собственнику." />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className={groups.criticalErrors > 0 ? "mb-4 border-red-200 bg-red-50 p-4" : groups.warningCount > 0 ? "mb-4 border-amber-200 bg-amber-50 p-4" : "mb-4 border-emerald-200 bg-emerald-50 p-4"}>
        <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">{healthStatus}</h3>
            <p className="mt-1 text-sm text-muted">
              Критические ошибки: {groups.criticalErrors}. Предупреждения: {groups.warningCount}. Критические ошибки нужно закрыть до формирования пакета руководителя открытия.
            </p>
          </div>
          <Badge tone={groups.criticalErrors > 0 ? "critical" : groups.warningCount > 0 ? "warning" : "success"}>{healthStatus}</Badge>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {groups.summary.map(([label, value]) => <Card key={label} className="p-3"><p className="text-xs text-muted">{label}</p><p className="mt-1 text-2xl font-semibold">{value}</p></Card>)}
      </div>
      <Card className="mt-4 p-4">
        <h3 className="text-lg font-semibold">Массовые действия для проблемных потребностей</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-end gap-2"><Select label="Плательщик" value={bulkPaymentOwner} options={[...PAYMENT_OWNERS]} onChange={setBulkPaymentOwner} /><Button variant="secondary" onClick={() => applyNeeds({ paymentOwner: bulkPaymentOwner })}>Назначить</Button></div>
          <div className="flex items-end gap-2"><Field label="Месяц"><input className={inputClass} type="date" value={bulkMonth} onChange={(event) => setBulkMonth(event.target.value)} /></Field><Button variant="secondary" onClick={() => applyNeeds({ periodMonth: bulkMonth })}>Назначить</Button></div>
          <div className="flex items-end gap-2"><Select label="Тип бюджета" value={bulkBudgetType} options={[...BUDGET_TYPES]} onChange={setBulkBudgetType} /><Button variant="secondary" onClick={() => applyNeeds({ budgetType: bulkBudgetType })}>Назначить</Button></div>
          <div className="flex items-end gap-2"><Select label="Статус" value={bulkStatus} options={[...LAUNCH_NEED_STATUSES]} onChange={setBulkStatus} /><Button variant="secondary" onClick={() => applyNeeds({ status: bulkStatus as LaunchNeed["status"] })}>Назначить</Button></div>
        </div>
      </Card>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <HealthList title="Потребности без плательщика" items={groups.needsWithoutPayment.map((item) => ({ href: `/launch-needs/${item.id}`, title: item.needItem, subtitle: item.departmentName || "служба не указана" }))} />
        <HealthList title="Потребности без месяца" items={groups.needsWithoutMonth.map((item) => ({ href: `/launch-needs/${item.id}`, title: item.needItem, subtitle: item.paymentOwner || "плательщик не указан" }))} />
        <HealthList title="Потребности без суммы" items={groups.needsWithoutAmount.map((item) => ({ href: `/launch-needs/${item.id}`, title: item.needItem, subtitle: "сумма 0" }))} />
        <HealthList title="Потребности без типа бюджета" items={groups.needsWithoutBudgetType.map((item) => ({ href: `/launch-needs/${item.id}`, title: item.needItem, subtitle: item.departmentName || "" }))} />
        <HealthList title="Бюджетные строки без статьи бюджета" items={groups.linesWithoutAccount.map((item) => ({ href: `/budget/lines/${item.id}`, title: item.itemName, subtitle: item.category }))} />
        <HealthList title="Бюджетные строки без версии бюджета" items={groups.linesWithoutVersion.map((item) => ({ href: `/budget/lines/${item.id}`, title: item.itemName, subtitle: item.category }))} />
        <HealthList title="Вопросы запуска без ответственного" items={groups.entitiesWithoutOwner.map((item) => ({ href: `/${routeForEntity(item.type)}/${item.id}/edit`, title: item.title, subtitle: item.section }))} />
        <HealthList title="Вопросы запуска без срока" items={groups.entitiesWithoutDueDate.map((item) => ({ href: `/${routeForEntity(item.type)}/${item.id}/edit`, title: item.title, subtitle: item.section }))} />
        <HealthList title="Служебные записки без срока ответа" items={groups.memosWithoutResponseDue.map((item) => ({ href: `/memos/${item.id}`, title: item.title, subtitle: item.memoNumber }))} />
        <HealthList title="Поручения без ответственного" items={groups.actionsWithoutResponsible.map((item) => ({ href: `/actions/${item.id}`, title: item.title, subtitle: item.status }))} />
        <HealthList title="Поручения без срока" items={groups.actionsWithoutDueDate.map((item) => ({ href: `/actions/${item.id}`, title: item.title, subtitle: item.responsible || "ответственный не указан" }))} />
      </div>
    </>
  );
}

export function OwnerPackagePage() {
  const { entities, departments, memos, actions, budgetLines, staffPlanPositions, outlets, launchNeeds, propertySettings, brandSettings, launchScenarios, meetingMinutes, weeklyReports, meetingAgendaItems, responsibilityItems } = useStore();
  const allBudgetLines = getAllBudgetLines(budgetLines, staffPlanPositions, outlets);
  const budgetKpis = calculateBudgetKpis(allBudgetLines);
  const cashGap = calculateCashGap(allBudgetLines, launchNeeds);
  const launchNeedKpis = calculateLaunchNeedKpis(launchNeeds);
  const settings = { property: propertySettings, brand: brandSettings };
  const activeEntities = entities.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const criticalBlockers = activeEntities.filter((item) => item.type === "blocker" && item.riskLevel === "Критический");
  const ownerDecisions = activeEntities.filter((item) => item.status === "Ожидает собственника" || (item.ownerActionRequired ?? item.ownerRequest).trim().length > 0 || item.escalationRequired);
  const uproPositions = activeEntities.filter((item) => item.riskLevel === "Критический" && (item.uproPosition.trim().length > 0 || (item.uproRecommendation ?? "").trim().length > 0));
  const criticalDepartments = departments.map(toDepartmentReadinessView).filter((item) => item.departmentStatus === "Критическая неготовность");
  const openActions = actions.filter((item) => item.status !== "Закрыто" && item.status !== "Снято");
  const activeScenario = launchScenarios.find((item) => item.isActive);
  const openAgenda = meetingAgendaItems.filter((item) => item.discussionStatus !== "Закрыто");
  const forwardedToClient = [
    ...entities.filter((item) => item.forwardedToClient).map((item) => `Вопрос: ${item.title}`),
    ...launchNeeds.filter((item) => item.forwardedToClient).map((item) => `Потребность: ${item.needItem}`),
    ...budgetLines.filter((item) => item.forwardedToClient).map((item) => `Бюджет: ${item.itemName}`),
    ...memos.filter((item) => item.forwardedToClient).map((item) => `Записка: ${item.memoNumber} — ${item.title}`),
    ...actions.filter((item) => item.forwardedToClient).map((item) => `Поручение: ${item.title}`),
    ...launchScenarios.filter((item) => item.forwardedToClient).map((item) => `Сценарий: ${item.name}`),
    ...weeklyReports.filter((item) => item.forwardedToClient).map((item) => `Отчёт: ${item.reportNumber} — ${item.title}`)
  ];
  const needsWithBudget = launchNeeds.filter((need) => need.linkedBudgetLineId || allBudgetLines.some((line) => line.sourceType === "launch_need" && line.sourceId === need.id));
  const needsWithoutBudget = launchNeeds.filter((need) => !need.linkedBudgetLineId && !allBudgetLines.some((line) => line.sourceType === "launch_need" && line.sourceId === need.id));

  return (
    <>
      <PageHeader
        title="Пакет руководителя открытия"
        description="Единый управленческий документ: запуск, решения, бюджет, потребность, cash gap, записки и поручения."
        actions={<Button data-readonly-safe="true" onClick={() => void downloadDocx("Пакет-руководителя-открытия.docx", ownerPackageToDocxParagraphs({ entities, departments, memos, actions, budgetLines: allBudgetLines, launchNeeds, launchScenarios, meetingMinutes, weeklyReports, meetingAgendaItems, responsibilityItems, settings }))}><Download aria-hidden="true" />Скачать DOCX</Button>}
      />
      <OwnerPackageSectionTabs />
      <Card className="bg-[#fbfaf6] p-5">
        <article className="mx-auto max-w-4xl rounded-md border border-border bg-white p-6 shadow-sm">
          <p className="text-sm font-semibold uppercase text-muted">{brandSettings.documentSignature}</p>
          <h2 className="mt-2 text-2xl font-semibold">Пакет руководителя открытия</h2>
          <p className="mt-2 text-sm text-muted">{propertySettings.name} · {formatDate(new Date().toISOString())}</p>
          <section className="mt-6 grid gap-4 md:grid-cols-2">
            <Info label="Бюджет запуска" value={money(budgetKpis.preopeningTotal)} />
            <Info label="ФОТ до открытия" value={money(budgetKpis.fotBeforeOpening)} />
            <Info label="Потребность запуска" value={money(launchNeedKpis.remaining)} />
            <Info label="Cash gap" value={money(cashGap.total)} />
            <Info label="Служебные записки" value={String(memos.length)} />
            <Info label="Открытые поручения" value={String(actions.filter((item) => item.status !== "Закрыто" && item.status !== "Снято").length)} />
          </section>
          <section className="mt-6 border-t border-border pt-5">
            <h3 className="text-lg font-semibold">Краткий вывод {brandSettings.companyName}</h3>
            <p className="mt-2 text-sm leading-6 text-muted">
              {brandSettings.companyName} фиксирует необходимость подтвердить решения заказчика / собственника, закрыть критические вопросы запуска и закрепить финансирование по cash gap до следующего штаба.
            </p>
          </section>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <PackagePreview title="Карта запуска" items={[
              `Критическая неготовность служб: ${criticalDepartments.length}`,
              `Критические блокеры: ${criticalBlockers.length}`,
              `Cash gap: ${money(cashGap.total)}`
            ]} />
            <PackagePreview title="Активный сценарий запуска" items={activeScenario ? [`${activeScenario.name}: ${activeScenario.description}`, `Финансовое влияние: ${activeScenario.financialImpact}`] : []} empty="Активный сценарий не выбран." />
            <PackagePreview title="Протоколы совещаний" items={meetingMinutes.slice(0, 5).map((item) => `${item.minuteNumber}: ${item.status}`)} empty="Протоколов пока нет." />
            <PackagePreview title="Отчёты" items={weeklyReports.slice(0, 5).map((item) => `${item.reportNumber}: ${item.reportType}`)} empty="Отчётов пока нет." />
            <PackagePreview title="Повестка совещания" items={openAgenda.slice(0, 5).map((item) => `${item.title}: ${item.discussionStatus}`)} empty="Повестка пока не заполнена." />
            <PackagePreview title="Матрица ответственности" items={responsibilityItems.slice(0, 5).map((item) => `${item.direction}: ${item.question} — ${item.responsible || "ответственный не указан"}`)} empty="Матрица ответственности пока не заполнена." />
            <PackagePreview title="Решения заказчика" items={ownerDecisions.slice(0, 5).map((item) => item.title)} empty="Решений заказчика не найдено." />
            <PackagePreview title="Позиция UPRO GROUP" items={uproPositions.slice(0, 5).map((item) => `${item.title}: ${item.uproRecommendation || item.uproPosition}`)} empty="Критических позиций UPRO GROUP не найдено." />
            <PackagePreview title="Критические блокеры" items={criticalBlockers.map((item) => item.title)} empty="Критических блокеров нет." />
            <PackagePreview title="Критическая неготовность служб" items={criticalDepartments.map((item) => `${item.name}: ${Math.round(item.finalReadiness)}%`)} empty="Критически неготовых служб нет." />
            <PackagePreview title="Потребность запуска" items={[`Остаток: ${money(launchNeedKpis.remaining)}`, `Критично к открытию: ${launchNeedKpis.critical}`, `Без источника оплаты: ${launchNeedKpis.undefinedPayment}`]} />
            <PackagePreview title="Бюджет запуска и ФОТ" items={[`Бюджет запуска: ${money(budgetKpis.preopeningTotal)}`, `ФОТ до открытия: ${money(budgetKpis.fotBeforeOpening)}`, `Cash gap: ${money(cashGap.total)}`]} />
            <PackagePreview title="Служебные записки" items={memos.slice(0, 5).map((memo) => `${memo.memoNumber}: ${memo.status}`)} empty="Служебных записок нет." />
            <PackagePreview title="Поручения" items={openActions.slice(0, 5).map((action) => `${action.title}: ${action.status}`)} empty="Открытых поручений нет." />
            <PackagePreview title="Передано заказчику" items={forwardedToClient.slice(0, 8)} empty="Вопросы заказчику пока не передавались." />
            <PackagePreview title="Связи потребность → бюджет" items={[
              `Связано с бюджетными строками: ${needsWithBudget.length}`,
              `Не связано с бюджетом: ${needsWithoutBudget.length}`,
              ...needsWithoutBudget.slice(0, 4).map((item) => `Без бюджета: ${item.needItem}`)
            ]} />
            <PackagePreview title="Следующие шаги" items={[
              "Подтвердить решения заказчика / собственника по критическим вопросам.",
              "Закрепить источники финансирования по cash gap.",
              "Обновить пакет к следующему штабу запуска."
            ]} />
          </div>
        </article>
      </Card>
    </>
  );
}

export function BackupPage() {
  const store = useStore();
  const readonly = useReadonlyMode();
  const [message, setMessage] = useState("");
  const modeStats = [
    ["Вопросы запуска", store.entities.length],
    ["Потребности", store.launchNeeds.length],
    ["Бюджетные строки", store.budgetLines.length],
    ["Staff positions", store.staffPlanPositions.length],
    ["Outlets", store.outlets.length],
    ["Memos", store.memos.length],
    ["Actions", store.actions.length]
  ];
  const exportJson = () => {
    downloadBlob(`hotel-launch-backup-${new Date().toISOString().slice(0, 10)}.json`, new Blob([JSON.stringify(store.exportState(), null, 2)], { type: "application/json" }));
  };
  const importJson = async (file: File) => {
    if (!window.confirm("Импорт JSON заменит текущее состояние приложения данными из файла. Продолжить?")) {
      return;
    }
    store.importState(JSON.parse(await file.text()));
    setMessage("JSON импортирован, состояние приложения восстановлено.");
  };
  const runDangerous = (question: string, action: () => void, successMessage: string) => {
    if (!window.confirm(question)) {
      return;
    }
    action();
    setMessage(successMessage);
  };

  return (
    <>
      <PageHeader title="Резервное копирование" description="Экспорт, импорт, очистка localStorage и переход к боевому объекту." />
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-4 p-4">
        <h3 className="text-lg font-semibold">Текущий режим</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <Info label="Режим" value={store.propertySettings.realMode ? "Реальный объект" : "Демо"} />
          <Info label="Автоподмешивание demo seed" value={store.propertySettings.demoSeedDisabled ? "Отключено" : "Включено"} />
          {modeStats.map(([label, value]) => <Info key={label} label={String(label)} value={String(value)} />)}
        </div>
      </Card>
      <div className="grid gap-4 xl:grid-cols-2">
        <Card className="p-4">
          <h3 className="text-lg font-semibold">Экспорт / импорт JSON</h3>
          <p className="mt-2 text-sm leading-6 text-muted">Экспорт безопасен. Импорт заменяет текущее состояние приложения данными из выбранного файла.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button data-readonly-safe="true" onClick={exportJson}><Download aria-hidden="true" />Экспорт всех данных JSON</Button>
            {!readonly ? <Field label="Импорт JSON"><input className={inputClass} type="file" accept=".json" onChange={(event) => event.target.files?.[0] ? void importJson(event.target.files[0]) : undefined} /></Field> : null}
          </div>
        </Card>
        <Card className="p-4">
          <h3 className="text-lg font-semibold">Боевой режим и демо-данные</h3>
          <p className="mt-2 text-sm leading-6 text-muted">Опасные действия требуют подтверждения. Перед очисткой демо-данных или localStorage рекомендуется сделать JSON backup.</p>
          <div className="mt-4 grid gap-3">
            <DangerAction
              title="Перейти в режим реального объекта"
              description="Удаляет демо-данные, оставляет настройки и справочники. Демо больше не будет подмешиваться автоматически."
              button="Перейти"
              onClick={() => runDangerous("Перейти в режим реального объекта и удалить все демо-данные рабочих разделов?", store.clearDemoDataForRealMode, "Режим реального объекта включён, demo seed отключён.")}
            />
            <DangerAction
              title="Очистить только демо-данные"
              description="Удаляет демо-записи из рабочих разделов: вопросы, потребности, бюджет, персонал, аутлеты, записки, поручения и отчёты."
              button="Очистить демо"
              danger
              onClick={() => runDangerous("Очистить демо-данные объекта? Справочники и настройки останутся, demo seed будет отключён.", store.clearDemoData, "Демо-данные очищены, автоподмешивание demo seed отключено.")}
            />
            <DangerAction
              title="Полный сброс localStorage"
              description="Удаляет все данные приложения на этом компьютере. Перед действием требуется backup."
              button="Полный сброс"
              danger
              onClick={() => runDangerous("Полностью очистить localStorage приложения и перезагрузить страницу? Сделайте backup перед продолжением.", store.hardResetAllData, "localStorage очищен.")}
            />
            <DangerAction
              title="Восстановить demo seed"
              description="Возвращает демонстрационные данные и снова включает demo mode."
              button="Восстановить demo seed"
              onClick={() => runDangerous("Восстановить demo seed? Текущее состояние будет заменено демо-набором.", store.restoreDemoSeed, "Demo seed восстановлен.")}
            />
          </div>
        </Card>
      </div>
    </>
  );
}

function DangerAction({
  title,
  description,
  button,
  danger = false,
  onClick
}: {
  title: string;
  description: string;
  button: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border p-3 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 text-sm leading-5 text-muted">{description}</p>
      </div>
      <Button className="shrink-0" variant={danger ? "danger" : "secondary"} onClick={onClick}>{button}</Button>
    </div>
  );
}

function getDataHealthGroups({
  launchNeeds,
  budgetLines,
  entities,
  memos,
  actions
}: {
  launchNeeds: ReturnType<typeof useStore>["launchNeeds"];
  budgetLines: ReturnType<typeof getAllBudgetLines>;
  entities: ReturnType<typeof useStore>["entities"];
  memos: ReturnType<typeof useStore>["memos"];
  actions: ReturnType<typeof useStore>["actions"];
}) {
  const needsWithoutPayment = launchNeeds.filter((item) => !item.paymentOwner || item.paymentOwner === "Не определено");
  const needsWithoutMonth = launchNeeds.filter((item) => !item.periodMonth);
  const needsWithoutAmount = launchNeeds.filter((item) => item.totalAmount <= 0 && item.remainingNeedAmount <= 0);
  const needsWithoutBudgetType = launchNeeds.filter((item) => !item.budgetType);
  const linesWithoutAccount = budgetLines.filter((item) => !item.budgetAccountId);
  const linesWithoutVersion = budgetLines.filter((item) => !item.budgetVersionId);
  const entitiesWithoutOwner = entities.filter((item) => !item.owner.trim());
  const entitiesWithoutDueDate = entities.filter((item) => !item.dueDate);
  const memosWithoutResponseDue = memos.filter((item) => !item.responseDueDate);
  const actionsWithoutResponsible = actions.filter((item) => !item.responsible.trim());
  const actionsWithoutDueDate = actions.filter((item) => !item.dueDate);
  const criticalErrors = needsWithoutAmount.length + needsWithoutPayment.length + linesWithoutAccount.length + entitiesWithoutOwner.length + actionsWithoutDueDate.length;
  const warningCount = needsWithoutMonth.length + needsWithoutBudgetType.length + linesWithoutVersion.length + entitiesWithoutDueDate.length + memosWithoutResponseDue.length + actionsWithoutResponsible.length;

  return {
    needsWithoutPayment,
    needsWithoutMonth,
    needsWithoutAmount,
    needsWithoutBudgetType,
    linesWithoutAccount,
    linesWithoutVersion,
    entitiesWithoutOwner,
    entitiesWithoutDueDate,
    memosWithoutResponseDue,
    actionsWithoutResponsible,
    actionsWithoutDueDate,
    criticalErrors,
    warningCount,
    summary: [
      ["Критические ошибки данных", criticalErrors],
      ["Потребности без плательщика", needsWithoutPayment.length],
      ["Потребности без месяца", needsWithoutMonth.length],
      ["Потребности без суммы", needsWithoutAmount.length],
      ["Строки без статьи бюджета", linesWithoutAccount.length],
      ["Вопросы без ответственного", entitiesWithoutOwner.length],
      ["Поручения без срока", actionsWithoutDueDate.length]
    ] as Array<[string, number]>
  };
}

function HealthList({ title, items }: { title: string; items: Array<{ href: string; title: string; subtitle: string }> }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">{title}</h3>
        <Badge tone={items.length ? "warning" : "success"}>{items.length}</Badge>
      </div>
      <div className="mt-3 grid gap-2">
        {items.length ? items.slice(0, 8).map((item) => (
          <Link key={item.href} href={item.href} className="rounded-md border border-border p-3 hover:bg-surface-muted">
            <p className="text-sm font-medium">{item.title}</p>
            <p className="mt-1 text-xs text-muted">{item.subtitle}</p>
          </Link>
        )) : <p className="text-sm text-muted">Проблем не найдено.</p>}
      </div>
    </Card>
  );
}

function PackagePreview({ title, items, empty = "Данных нет." }: { title: string; items: string[]; empty?: string }) {
  return (
    <section className="rounded-md border border-border bg-surface-muted p-4">
      <h3 className="text-base font-semibold">{title}</h3>
      {items.length ? (
        <ul className="mt-2 grid gap-1.5 text-sm leading-6 text-muted">
          {items.map((item) => <li key={item}>{item}</li>)}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted">{empty}</p>
      )}
    </section>
  );
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: readonly string[]; onChange: (value: string) => void }) {
  return <Field label={label}><select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select></Field>;
}

function Info({ label, value }: { label: string; value: string }) {
  return <div><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 text-sm leading-5">{value}</dd></div>;
}

function routeForEntity(type: string) {
  const map: Record<string, string> = {
    blocker: "blockers",
    risk: "risks",
    decision: "decisions",
    "budget-change": "budget-changes",
    document: "documents",
    contract: "contracts",
    procurement: "procurement",
    "contractor-note": "contractors",
    staffing: "staffing",
    department: "departments"
  };
  return map[type] || "dashboard";
}
