"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { RISK_LEVELS, STATUSES, type EntityType, type NewEntityInput, type RiskLevel, type Status } from "@/lib/types";
import { useStore } from "@/lib/store";

const defaultsByType: Record<EntityType, Pick<NewEntityInput, "section" | "title">> = {
  blocker: { section: "Открытие", title: "" },
  risk: { section: "Запуск", title: "" },
  decision: { section: "Решения заказчика", title: "" },
  "budget-change": { section: "Бюджет", title: "" },
  staffing: { section: "Персонал", title: "" },
  department: { section: "Готовность службы", title: "" },
  document: { section: "Документы", title: "" },
  contract: { section: "Договоры", title: "" },
  procurement: { section: "Закупки", title: "" },
  "contractor-note": { section: "Подрядчики", title: "" }
};

export function EntityCreateForm({ type, noun }: { type: EntityType; noun: string }) {
  const { addEntity } = useStore();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [section, setSection] = useState(defaultsByType[type].section);
  const [status, setStatus] = useState<Status>("В работе");
  const [riskLevel, setRiskLevel] = useState<RiskLevel>("Средний");
  const [dueDate, setDueDate] = useState("2026-05-20");
  const [owner, setOwner] = useState("Генеральный менеджер");
  const [description, setDescription] = useState("");
  const [ownerRequest, setOwnerRequest] = useState("");

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) {
      return;
    }

    addEntity({
      type,
      section,
      title,
      description: description || "Описание будет уточнено на ближайшем штабе запуска.",
      status,
      riskLevel,
      openingDateImpact: "Влияние требует оценки ответственного и подтверждения на штабе.",
      financialImpact: "Финансовое влияние требует расчета или подтверждения бюджета.",
      operationalRisks: "Операционные риски требуют детализации ответственным подразделением.",
      owner,
      coOwner: "UPRO GROUP",
      dueDate,
      ownerRequest: ownerRequest || "Подтвердить решение, срок и допустимый сценарий действий.",
      uproPosition: "UPRO GROUP рекомендует зафиксировать решение и контрольный срок."
    });

    setTitle("");
    setDescription("");
    setOwnerRequest("");
    setOpen(false);
  };

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)}>
        <Plus aria-hidden="true" />
        Создать {noun}
      </Button>
    );
  }

  return (
    <Card className="mb-6 p-4">
      <form className="flex flex-col gap-4" onSubmit={submit}>
        <div className="flex items-start justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold">Новая запись</h3>
            <p className="text-sm text-muted">Заполните минимум, остальное можно уточнить после штаба.</p>
          </div>
          <Button type="button" variant="ghost" onClick={() => setOpen(false)} aria-label="Закрыть форму">
            <X aria-hidden="true" />
          </Button>
        </div>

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
          <Field label="Срок">
            <input className={inputClass} type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          </Field>
        </div>

        <Field label="Описание">
          <textarea className={textareaClass} value={description} onChange={(event) => setDescription(event.target.value)} />
        </Field>
        <Field label="Что требуется от заказчика / собственника">
          <textarea className={textareaClass} value={ownerRequest} onChange={(event) => setOwnerRequest(event.target.value)} />
        </Field>

        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="secondary" onClick={() => setOpen(false)}>
            Отмена
          </Button>
          <Button type="submit">Сохранить</Button>
        </div>
      </form>
    </Card>
  );
}
