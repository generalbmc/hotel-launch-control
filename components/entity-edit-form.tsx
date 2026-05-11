"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { useStore } from "@/lib/store";
import { RISK_LEVELS, STATUSES, type EntityType, type RiskLevel, type Status } from "@/lib/types";

export function EntityEditForm({ id, type, backHref }: { id: string; type: EntityType; backHref: string }) {
  const router = useRouter();
  const { entities, updateEntity } = useStore();
  const entity = useMemo(() => entities.find((item) => item.id === id && item.type === type), [entities, id, type]);

  const [title, setTitle] = useState(entity?.title ?? "");
  const [section, setSection] = useState(entity?.section ?? "");
  const [description, setDescription] = useState(entity?.description ?? "");
  const [status, setStatus] = useState<Status>(entity?.status ?? "В работе");
  const [riskLevel, setRiskLevel] = useState<RiskLevel>(entity?.riskLevel ?? "Средний");
  const [openingDateImpact, setOpeningDateImpact] = useState(entity?.openingDateImpact ?? "");
  const [financialImpact, setFinancialImpact] = useState(entity?.financialImpact ?? "");
  const [operationalRisks, setOperationalRisks] = useState(entity?.operationalRisks ?? "");
  const [owner, setOwner] = useState(entity?.owner ?? "");
  const [coOwner, setCoOwner] = useState(entity?.coOwner ?? "");
  const [dueDate, setDueDate] = useState(entity?.dueDate ?? "");
  const [ownerRequest, setOwnerRequest] = useState(entity?.ownerRequest ?? "");
  const [uproPosition, setUproPosition] = useState(entity?.uproPosition ?? "");
  const [uproRecommendation, setUproRecommendation] = useState(entity?.uproRecommendation ?? "");
  const [escalationRequired, setEscalationRequired] = useState(entity?.escalationRequired ?? false);
  const [escalationReason, setEscalationReason] = useState(entity?.escalationReason ?? "");
  const [memoRequired, setMemoRequired] = useState(entity?.memoRequired ?? entity?.needsMemo ?? false);

  useEffect(() => {
    if (!entity) {
      return;
    }

    setTitle(entity.title);
    setSection(entity.section);
    setDescription(entity.description);
    setStatus(entity.status);
    setRiskLevel(entity.riskLevel);
    setOpeningDateImpact(entity.openingDateImpact);
    setFinancialImpact(entity.financialImpact);
    setOperationalRisks(entity.operationalRisks);
    setOwner(entity.owner);
    setCoOwner(entity.coOwner);
    setDueDate(entity.dueDate);
    setOwnerRequest(entity.ownerRequest);
    setUproPosition(entity.uproPosition);
    setUproRecommendation(entity.uproRecommendation ?? "");
    setEscalationRequired(entity.escalationRequired ?? false);
    setEscalationReason(entity.escalationReason ?? "");
    setMemoRequired(entity.memoRequired ?? entity.needsMemo);
  }, [entity]);

  if (!entity) {
    return (
      <>
        <PageHeader title="Редактирование" description="Запись не найдена или относится к другому разделу." />
        <Link href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          Вернуться к списку
        </Link>
      </>
    );
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateEntity(entity.id, {
      title,
      section,
      description,
      status,
      riskLevel,
      openingDateImpact,
      financialImpact,
      operationalRisks,
      owner,
      coOwner,
      dueDate,
      ownerRequest,
      ownerActionRequired: ownerRequest,
      uproPosition,
      uproRecommendation,
      escalationRequired,
      escalationReason,
      memoRequired,
      needsMemo: memoRequired,
      memoStatus: memoRequired && entity.memoStatus === "Не требуется" ? "Нужна" : entity.memoStatus
    });
    router.push(backHref);
  };

  return (
    <>
      <PageHeader
        title="Редактирование карточки"
        description="Обновите статус, влияние на запуск, запрос к заказчику / собственнику и позицию UPRO GROUP."
        actions={
          <Link href={backHref} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
            <ArrowLeft aria-hidden="true" />
            К списку
          </Link>
        }
      />

      <Card className="p-5">
        <form className="flex flex-col gap-5" onSubmit={submit}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Название">
              <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
            </Field>
            <Field label="Раздел">
              <input className={inputClass} value={section} onChange={(event) => setSection(event.target.value)} />
            </Field>
            <Field label="Статус">
              <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as Status)}>
                {STATUSES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Уровень риска">
              <select className={inputClass} value={riskLevel} onChange={(event) => setRiskLevel(event.target.value as RiskLevel)}>
                {RISK_LEVELS.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Ответственный">
              <input className={inputClass} value={owner} onChange={(event) => setOwner(event.target.value)} />
            </Field>
            <Field label="Соисполнитель">
              <input className={inputClass} value={coOwner} onChange={(event) => setCoOwner(event.target.value)} />
            </Field>
            <Field label="Срок">
              <input className={inputClass} type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            </Field>
            <label className="flex items-center gap-3 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm font-medium">
              <input type="checkbox" checked={memoRequired} onChange={(event) => setMemoRequired(event.target.checked)} />
              Нужна служебная записка
            </label>
          </div>

          <Field label="Описание">
            <textarea className={textareaClass} value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          <div className="grid gap-4 lg:grid-cols-2">
            <Field label="Влияние на дату открытия">
              <textarea className={textareaClass} value={openingDateImpact} onChange={(event) => setOpeningDateImpact(event.target.value)} />
            </Field>
            <Field label="Финансовое влияние">
              <textarea className={textareaClass} value={financialImpact} onChange={(event) => setFinancialImpact(event.target.value)} />
            </Field>
            <Field label="Операционные риски">
              <textarea className={textareaClass} value={operationalRisks} onChange={(event) => setOperationalRisks(event.target.value)} />
            </Field>
            <Field label="Что требуется от заказчика / собственника">
              <textarea className={textareaClass} value={ownerRequest} onChange={(event) => setOwnerRequest(event.target.value)} />
            </Field>
          </div>
          <Field label="Позиция UPRO GROUP">
            <textarea className={textareaClass} value={uproPosition} onChange={(event) => setUproPosition(event.target.value)} />
          </Field>
          <Field label="Рекомендация UPRO GROUP">
            <textarea className={textareaClass} value={uproRecommendation} onChange={(event) => setUproRecommendation(event.target.value)} />
          </Field>
          <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
            <label className="flex items-center gap-3 rounded-md border border-border bg-surface-muted px-3 py-2 text-sm font-medium">
              <input type="checkbox" checked={escalationRequired} onChange={(event) => setEscalationRequired(event.target.checked)} />
              Требуется эскалация
            </label>
            <Field label="Причина эскалации">
              <input className={inputClass} value={escalationReason} onChange={(event) => setEscalationReason(event.target.value)} />
            </Field>
          </div>

          <div className="flex flex-wrap justify-end gap-2">
            <Link href={backHref} className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              Отмена
            </Link>
            <Button type="submit">
              <Save aria-hidden="true" />
              Сохранить изменения
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
