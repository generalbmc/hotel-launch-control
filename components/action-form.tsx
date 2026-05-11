"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PageHeader } from "@/components/page-header";
import { Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { useStore } from "@/lib/store";
import { ACTION_PRIORITIES, ACTION_STATUSES, type ActionPriority, type ActionStatus } from "@/lib/types";

export function ActionForm({ id }: { id?: string }) {
  const router = useRouter();
  const { actions, addAction, updateAction } = useStore();
  const action = useMemo(() => actions.find((item) => item.id === id), [actions, id]);
  const isEdit = Boolean(id);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [responsible, setResponsible] = useState("Генеральный менеджер");
  const [coResponsible, setCoResponsible] = useState("UPRO GROUP");
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<ActionStatus>("Новое");
  const [priority, setPriority] = useState<ActionPriority>("Средний");
  const [openingDateImpact, setOpeningDateImpact] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    if (!action) {
      return;
    }

    setTitle(action.title);
    setDescription(action.description);
    setResponsible(action.responsible);
    setCoResponsible(action.coResponsible);
    setDueDate(action.dueDate);
    setStatus(action.status);
    setPriority(action.priority);
    setOpeningDateImpact(action.openingDateImpact);
    setComment(action.comment);
  }, [action]);

  if (isEdit && !action) {
    return (
      <>
        <PageHeader title="Поручение" description="Поручение не найдено." />
        <Link href="/actions" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium">
          <ArrowLeft aria-hidden="true" />
          К поручениям
        </Link>
      </>
    );
  }

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const payload = {
      title,
      description,
      responsible,
      coResponsible,
      dueDate,
      status,
      priority,
      openingDateImpact,
      comment
    };

    if (action) {
      updateAction(action.id, payload);
      router.push(`/actions/${action.id}`);
      return;
    }

    const created = addAction(payload);
    router.push(`/actions/${created.id}`);
  };

  return (
    <>
      <PageHeader
        title={isEdit ? "Редактировать поручение" : "Новое поручение"}
        description="Поручение фиксирует конкретное действие, ответственного, срок и влияние на запуск."
        actions={
          <Link href="/actions" className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
            <ArrowLeft aria-hidden="true" />
            К поручениям
          </Link>
        }
      />

      <Card className="p-5">
        <form className="flex flex-col gap-5" onSubmit={submit}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Название">
              <input className={inputClass} value={title} onChange={(event) => setTitle(event.target.value)} required />
            </Field>
            <Field label="Ответственный">
              <input className={inputClass} value={responsible} onChange={(event) => setResponsible(event.target.value)} />
            </Field>
            <Field label="Соисполнитель">
              <input className={inputClass} value={coResponsible} onChange={(event) => setCoResponsible(event.target.value)} />
            </Field>
            <Field label="Срок">
              <input className={inputClass} type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
            </Field>
            <Field label="Статус">
              <select className={inputClass} value={status} onChange={(event) => setStatus(event.target.value as ActionStatus)}>
                {ACTION_STATUSES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
            <Field label="Приоритет">
              <select className={inputClass} value={priority} onChange={(event) => setPriority(event.target.value as ActionPriority)}>
                {ACTION_PRIORITIES.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Описание">
            <textarea className={textareaClass} value={description} onChange={(event) => setDescription(event.target.value)} />
          </Field>
          <Field label="Влияние на дату открытия">
            <textarea className={textareaClass} value={openingDateImpact} onChange={(event) => setOpeningDateImpact(event.target.value)} />
          </Field>
          <Field label="Комментарий">
            <textarea className={textareaClass} value={comment} onChange={(event) => setComment(event.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <Link href="/actions" className="inline-flex min-h-10 items-center rounded-md border border-border bg-surface px-4 py-2 text-sm font-medium hover:bg-surface-muted">
              Отмена
            </Link>
            <Button type="submit">
              <Save aria-hidden="true" />
              Сохранить
            </Button>
          </div>
        </form>
      </Card>
    </>
  );
}
