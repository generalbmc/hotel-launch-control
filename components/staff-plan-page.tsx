"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, BriefcaseBusiness, CalendarDays, Plus, UserRoundPlus, UsersRound, WalletCards } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import {
  calculateMonthRows,
  calculateMonthlyTotal,
  calculateStaffPlanKpis,
  employmentTypes,
  money,
  outletTypes,
  schedulePatterns,
  staffPositionTemplates
} from "@/lib/staff-plan";
import { useStore } from "@/lib/store";
import type { NewOutletInput, NewStaffPlanPositionInput } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const openingDate = "2026-06-01";
const fotLimitBeforeOpening = 12_000_000;

const emptyOutlet: NewOutletInput = {
  name: "",
  departmentName: "Служба питания",
  outletType: "Ресторан",
  openingDate: "2026-06-01",
  operatingHours: "",
  status: "В работе",
  comment: ""
};

const emptyPosition: NewStaffPlanPositionInput = {
  departmentName: "Служба питания",
  outletId: null,
  positionName: "",
  shiftType: "2/2 день",
  postsPerShift: 1,
  shiftsPerDay: 1,
  schedulePattern: "2/2 день",
  plannedHeadcount: 1,
  monthlySalary: 70000,
  shiftRate: null,
  taxRate: 30.2,
  startDate: "2026-05-20",
  endDate: null,
  employmentType: "штат",
  status: "В работе",
  comment: ""
};

export function StaffPlanPage() {
  const { outlets, staffPlanPositions, addOutlet, addStaffPlanPosition, addEntity, entities } = useStore();
  const [outletForm, setOutletForm] = useState<NewOutletInput>(emptyOutlet);
  const [positionForm, setPositionForm] = useState<NewStaffPlanPositionInput>(emptyPosition);
  const [message, setMessage] = useState("");
  const kpis = useMemo(() => calculateStaffPlanKpis(staffPlanPositions), [staffPlanPositions]);
  const monthRows = useMemo(() => calculateMonthRows(staffPlanPositions), [staffPlanPositions]);
  const departments = Array.from(new Set([...outlets.map((item) => item.departmentName), ...staffPlanPositions.map((item) => item.departmentName)])).sort();
  const hasCriticalVacancy = kpis.criticalVacancies > 0;
  const isFotAboveLimit = kpis.fotBeforeOpening > fotLimitBeforeOpening;
  const hasExistingLaunchItem = entities.some((item) => item.type === "staffing" && item.title === "План персонала и ФОТ");

  const updateOutlet = (patch: Partial<NewOutletInput>) => setOutletForm((current) => ({ ...current, ...patch }));
  const updatePosition = (patch: Partial<NewStaffPlanPositionInput>) => setPositionForm((current) => ({ ...current, ...patch }));

  const createOutlet = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!outletForm.name.trim()) {
      setMessage("Укажите название аутлета.");
      return;
    }
    addOutlet(outletForm);
    setOutletForm(emptyOutlet);
    setMessage("Аутлет добавлен в план запуска.");
  };

  const createPosition = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!positionForm.positionName.trim()) {
      setMessage("Укажите должность.");
      return;
    }
    addStaffPlanPosition({
      ...positionForm,
      shiftType: positionForm.schedulePattern,
      outletId: positionForm.outletId || null,
      endDate: positionForm.endDate || null,
      shiftRate: positionForm.shiftRate || null
    });
    setPositionForm(emptyPosition);
    setMessage("Должность добавлена в план персонала.");
  };

  const addTemplate = (template: NewStaffPlanPositionInput) => {
    addStaffPlanPosition({
      ...template,
      positionName: `${template.positionName}`,
      outletId: template.outletId || null
    });
    setMessage(`Шаблон добавлен: ${template.positionName}.`);
  };

  const createStaffLaunchIssue = () => {
    if (!hasCriticalVacancy && !isFotAboveLimit) {
      setMessage("Критических вакансий и превышения лимита ФОТ до открытия сейчас нет.");
      return;
    }
    if (hasExistingLaunchItem) {
      setMessage("Вопрос запуска по плану персонала и ФОТ уже создан.");
      return;
    }

    addEntity({
      type: "staffing",
      section: "Персонал",
      departmentName: "HR / персонал",
      title: "План персонала и ФОТ",
      description: `В плане ${kpis.totalHeadcount} сотрудников. Критических вакансий: ${kpis.criticalVacancies}. ФОТ до открытия: ${money(kpis.fotBeforeOpening)} при лимите ${money(fotLimitBeforeOpening)}.`,
      status: "Под риском",
      riskLevel: hasCriticalVacancy ? "Критический" : "Высокий",
      openingDateImpact: "Незакрытые критические вакансии или превышение ФОТ до открытия могут повлиять на готовность служб к плановой дате запуска.",
      financialImpact: "Требуется контроль ФОТ до открытия, налоговых начислений и сценариев сезонного найма.",
      operationalRisks: "Риск выхода служб в запуск без минимального состава, роста переработок и снижения качества сервиса.",
      owner: "HR / генеральный менеджер",
      coOwner: "UPRO GROUP",
      dueDate: openingDate,
      ownerRequest: "Подтвердить приоритеты закрытия критических вакансий и допустимый лимит ФОТ до открытия.",
      uproPosition: "UPRO GROUP считает необходимым еженедельно контролировать план персонала, ФОТ и даты выхода сотрудников до открытия объекта."
    });
    setMessage("Вопрос запуска по персоналу и ФОТ создан.");
  };

  return (
    <>
      <PageHeader
        title="План персонала и ФОТ"
        description="План ставок, аутлетов, графиков, дат выхода и ФОТ до открытия объекта."
        actions={
          <Button onClick={createStaffLaunchIssue}>
            <AlertTriangle aria-hidden="true" />
            Создать вопрос запуска по персоналу
          </Button>
        }
      />

      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Всего ставок" value={kpis.totalPositions} icon={<BriefcaseBusiness aria-hidden="true" />} />
        <Kpi label="Всего сотрудников" value={kpis.totalHeadcount} icon={<UsersRound aria-hidden="true" />} />
        <Kpi label="ФОТ в месяц без налогов" value={money(kpis.monthlyFot)} icon={<WalletCards aria-hidden="true" />} />
        <Kpi label="Налоги / начисления" value={money(kpis.monthlyTaxes)} icon={<WalletCards aria-hidden="true" />} />
        <Kpi label="ФОТ в месяц с налогами" value={money(kpis.monthlyTotal)} icon={<WalletCards aria-hidden="true" />} />
        <Kpi label="ФОТ до открытия" value={money(kpis.fotBeforeOpening)} icon={<CalendarDays aria-hidden="true" />} tone={isFotAboveLimit ? "danger" : "neutral"} />
        <Kpi label="Критические вакансии" value={kpis.criticalVacancies} icon={<AlertTriangle aria-hidden="true" />} tone={hasCriticalVacancy ? "danger" : "neutral"} />
        <Kpi label="Выходят в текущем месяце" value={kpis.startsThisMonth} icon={<UserRoundPlus aria-hidden="true" />} />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        <section className="grid gap-4">
          <Card className="p-4">
            <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="text-lg font-semibold">Должности</h3>
                <p className="mt-1 text-sm text-muted">План сотрудников, графики, оклады, налоги и даты выхода.</p>
              </div>
              <Badge tone={hasCriticalVacancy ? "danger" : "success"}>{hasCriticalVacancy ? "есть критические вакансии" : "без критических вакансий"}</Badge>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[1180px] text-left text-sm">
                <thead className="bg-surface-muted text-xs uppercase text-muted">
                  <tr>
                    <th className="px-3 py-3">Департамент</th>
                    <th className="px-3 py-3">Аутлет</th>
                    <th className="px-3 py-3">Должность</th>
                    <th className="px-3 py-3">График</th>
                    <th className="px-3 py-3">Постов</th>
                    <th className="px-3 py-3">Смен</th>
                    <th className="px-3 py-3">План</th>
                    <th className="px-3 py-3">Оклад</th>
                    <th className="px-3 py-3">Налог %</th>
                    <th className="px-3 py-3">ФОТ с налогами</th>
                    <th className="px-3 py-3">Дата выхода</th>
                    <th className="px-3 py-3">Статус</th>
                    <th className="px-3 py-3">Действие</th>
                  </tr>
                </thead>
                <tbody>
                  {staffPlanPositions.map((position) => {
                    const outlet = outlets.find((item) => item.id === position.outletId);
                    return (
                      <tr key={position.id} className="border-t border-border align-top">
                        <td className="px-3 py-3">{position.departmentName}</td>
                        <td className="px-3 py-3">{outlet?.name || "Без аутлета"}</td>
                        <td className="px-3 py-3 font-medium">{position.positionName}</td>
                        <td className="px-3 py-3">{position.schedulePattern}</td>
                        <td className="px-3 py-3">{position.postsPerShift}</td>
                        <td className="px-3 py-3">{position.shiftsPerDay}</td>
                        <td className="px-3 py-3">{position.plannedHeadcount}</td>
                        <td className="px-3 py-3">{money(position.monthlySalary)}</td>
                        <td className="px-3 py-3">{position.taxRate}</td>
                        <td className="px-3 py-3 font-medium">{money(calculateMonthlyTotal(position, new Date().getMonth()))}</td>
                        <td className="px-3 py-3">{position.startDate ? formatDate(position.startDate) : "Не указана"}</td>
                        <td className="px-3 py-3">
                          <Badge tone={position.status === "Критическая вакансия" ? "danger" : position.status === "Закрыто" ? "success" : "warning"}>{position.status}</Badge>
                        </td>
                        <td className="px-3 py-3">
                          <Button variant="secondary" onClick={() => addTemplate({ ...position, positionName: `${position.positionName} копия` })}>
                            <Plus aria-hidden="true" />
                            Копировать
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold">Помесячный расчёт ФОТ на 2026 год</h3>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead className="bg-surface-muted text-xs uppercase text-muted">
                  <tr>
                    <th className="px-3 py-3">Месяц</th>
                    <th className="px-3 py-3">ФОТ без налогов</th>
                    <th className="px-3 py-3">Налоги</th>
                    <th className="px-3 py-3">ФОТ с налогами</th>
                    <th className="px-3 py-3">Сотрудников</th>
                  </tr>
                </thead>
                <tbody>
                  {monthRows.map((row) => (
                    <tr key={row.name} className="border-t border-border">
                      <td className="px-3 py-3 font-medium">{row.name}</td>
                      <td className="px-3 py-3">{money(row.fot)}</td>
                      <td className="px-3 py-3">{money(row.taxes)}</td>
                      <td className="px-3 py-3 font-semibold">{money(row.total)}</td>
                      <td className="px-3 py-3">{row.headcount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        <aside className="grid gap-4 content-start">
          <Card className="p-4">
            <h3 className="text-lg font-semibold">Создать должность</h3>
            <form className="mt-4 grid gap-3" onSubmit={createPosition}>
              <Field label="Департамент">
                <input className={inputClass} value={positionForm.departmentName} onChange={(event) => updatePosition({ departmentName: event.target.value })} list="staff-plan-departments" />
              </Field>
              <datalist id="staff-plan-departments">
                {departments.map((item) => <option key={item} value={item} />)}
              </datalist>
              <Field label="Аутлет">
                <select className={inputClass} value={positionForm.outletId ?? ""} onChange={(event) => updatePosition({ outletId: event.target.value || null })}>
                  <option value="">Без аутлета</option>
                  {outlets.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </select>
              </Field>
              <Field label="Должность">
                <input className={inputClass} value={positionForm.positionName} onChange={(event) => updatePosition({ positionName: event.target.value })} />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <SelectField label="График" value={positionForm.schedulePattern} options={schedulePatterns} onChange={(value) => updatePosition({ schedulePattern: value, shiftType: value })} />
                <SelectField label="Тип занятости" value={positionForm.employmentType} options={employmentTypes} onChange={(value) => updatePosition({ employmentType: value })} />
                <NumberField label="Постов в смену" value={positionForm.postsPerShift} onChange={(value) => updatePosition({ postsPerShift: value })} />
                <NumberField label="Смен в сутки" value={positionForm.shiftsPerDay} onChange={(value) => updatePosition({ shiftsPerDay: value })} />
                <NumberField label="План сотрудников" value={positionForm.plannedHeadcount} onChange={(value) => updatePosition({ plannedHeadcount: value })} />
                <NumberField label="Оклад" value={positionForm.monthlySalary} onChange={(value) => updatePosition({ monthlySalary: value })} />
                <NumberField label="Налог %" value={positionForm.taxRate} step="0.1" onChange={(value) => updatePosition({ taxRate: value })} />
                <Field label="Дата выхода">
                  <input className={inputClass} type="date" value={positionForm.startDate ?? ""} onChange={(event) => updatePosition({ startDate: event.target.value || null })} />
                </Field>
              </div>
              <Field label="Статус">
                <select className={inputClass} value={positionForm.status} onChange={(event) => updatePosition({ status: event.target.value })}>
                  <option>В работе</option>
                  <option>Критическая вакансия</option>
                  <option>Закрыто</option>
                  <option>Снято</option>
                </select>
              </Field>
              <Field label="Комментарий">
                <textarea className={textareaClass} value={positionForm.comment} onChange={(event) => updatePosition({ comment: event.target.value })} />
              </Field>
              <Button type="submit">
                <Plus aria-hidden="true" />
                Добавить должность
              </Button>
            </form>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold">Быстрые шаблоны должностей</h3>
            <div className="mt-4 grid gap-2">
              {staffPositionTemplates.map((template) => (
                <Button key={template.positionName} variant="secondary" onClick={() => addTemplate(template)}>
                  <Plus aria-hidden="true" />
                  {template.positionName}
                </Button>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-lg font-semibold">Создать аутлет</h3>
            <form className="mt-4 grid gap-3" onSubmit={createOutlet}>
              <Field label="Название">
                <input className={inputClass} value={outletForm.name} onChange={(event) => updateOutlet({ name: event.target.value })} />
              </Field>
              <Field label="Департамент">
                <input className={inputClass} value={outletForm.departmentName} onChange={(event) => updateOutlet({ departmentName: event.target.value })} />
              </Field>
              <SelectField label="Тип" value={outletForm.outletType} options={outletTypes} onChange={(value) => updateOutlet({ outletType: value })} />
              <Field label="Дата запуска">
                <input className={inputClass} type="date" value={outletForm.openingDate ?? ""} onChange={(event) => updateOutlet({ openingDate: event.target.value || null })} />
              </Field>
              <Field label="Режим работы">
                <input className={inputClass} value={outletForm.operatingHours ?? ""} onChange={(event) => updateOutlet({ operatingHours: event.target.value })} />
              </Field>
              <Field label="Статус">
                <select className={inputClass} value={outletForm.status} onChange={(event) => updateOutlet({ status: event.target.value })}>
                  <option>В работе</option>
                  <option>Готово</option>
                  <option>Под риском</option>
                  <option>Не готово</option>
                </select>
              </Field>
              <Field label="Комментарий">
                <textarea className={textareaClass} value={outletForm.comment} onChange={(event) => updateOutlet({ comment: event.target.value })} />
              </Field>
              <Button type="submit">
                <Plus aria-hidden="true" />
                Добавить аутлет
              </Button>
            </form>
          </Card>
        </aside>
      </div>
    </>
  );
}

function Kpi({ label, value, icon, tone = "neutral" }: { label: string; value: string | number; icon: React.ReactNode; tone?: "neutral" | "danger" }) {
  return (
    <Card className="p-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs text-muted">{label}</p>
          <p className="mt-1 break-words text-xl font-semibold">{value}</p>
        </div>
        <div className={tone === "danger" ? "text-danger" : "text-primary"}>{icon}</div>
      </div>
    </Card>
  );
}

function NumberField({ label, value, onChange, step = "1" }: { label: string; value: number; onChange: (value: number) => void; step?: string }) {
  return (
    <Field label={label}>
      <input className={inputClass} type="number" min="0" step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </Field>
  );
}

function SelectField({ label, value, options, onChange }: { label: string; value: string; options: string[]; onChange: (value: string) => void }) {
  return (
    <Field label={label}>
      <select className={inputClass} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option}>{option}</option>)}
      </select>
    </Field>
  );
}
