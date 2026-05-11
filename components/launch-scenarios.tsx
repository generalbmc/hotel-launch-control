"use client";

import Link from "next/link";
import { FileText, MailPlus, Plus, SendToBack } from "lucide-react";
import { useState } from "react";
import { ClientActions } from "@/components/client-actions";
import { PageHeader } from "@/components/page-header";
import { Badge, Button, Card, Field, inputClass, textareaClass } from "@/components/ui";
import { LAUNCH_SCENARIO_STATUSES, type LaunchScenario, type NewLaunchScenarioInput } from "@/lib/types";
import { useStore } from "@/lib/store";

const emptyScenario: NewLaunchScenarioInput = {
  name: "",
  description: "",
  conditions: "",
  advantages: "",
  risks: "",
  financialImpact: "",
  customerDecisionRequired: true,
  status: "Черновик",
  isActive: false
};

export function LaunchScenarios() {
  const {
    launchScenarios,
    addLaunchScenario,
    updateLaunchScenario,
    setActiveLaunchScenario,
    createMemoFromLaunchScenario,
    createActionFromLaunchScenario,
    forwardToClient,
    createCommunicationForSource
  } = useStore();
  const [draft, setDraft] = useState<NewLaunchScenarioInput>(emptyScenario);
  const [message, setMessage] = useState("");
  const activeScenario = launchScenarios.find((item) => item.isActive);

  const createScenario = () => {
    if (!draft.name.trim()) {
      setMessage("Укажите название сценария.");
      return;
    }
    addLaunchScenario(draft);
    setDraft(emptyScenario);
    setMessage("Сценарий запуска создан.");
  };

  return (
    <>
      <PageHeader
        title="Сценарии запуска"
        description="Управляемые сценарии запуска: выбор активного сценария влияет на dashboard, совещание, Go / No-Go и пакеты."
      />
      <Card className="mb-4 border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">
        Раздел в доработке. В аварийной версии v1.3.2 сценарии доступны по прямой ссылке, но не входят в основной рабочий контур.
      </Card>
      {message ? <Card className="mb-4 border-accent/40 bg-accent-soft p-3 text-sm font-medium">{message}</Card> : null}
      <Card className="mb-5 p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">Активный сценарий</h3>
            <p className="mt-1 text-sm text-muted">{activeScenario ? `${activeScenario.name}: ${activeScenario.description}` : "Активный сценарий не выбран."}</p>
          </div>
          {activeScenario ? (
            <div className="flex flex-wrap gap-2">
              <Badge tone="success">Активный</Badge>
              <Link href="/go-no-go" className="inline-flex min-h-9 items-center rounded-md border border-border px-3 py-2 text-sm font-medium">Go / No-Go</Link>
            </div>
          ) : null}
        </div>
      </Card>

      <Card className="mb-5 p-4">
        <h3 className="text-lg font-semibold">Создать сценарий</h3>
        <div className="mt-4 grid gap-3 lg:grid-cols-3">
          <Field label="Название"><input className={inputClass} value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} /></Field>
          <Field label="Статус">
            <select className={inputClass} value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value })}>
              {LAUNCH_SCENARIO_STATUSES.map((status) => <option key={status}>{status}</option>)}
            </select>
          </Field>
          <label className="flex items-center gap-2 pt-7 text-sm"><input type="checkbox" checked={draft.isActive} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} />Сделать активным</label>
          <div className="lg:col-span-3"><Field label="Описание"><textarea className={textareaClass} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></Field></div>
          <Field label="Условия применения"><textarea className={textareaClass} value={draft.conditions} onChange={(event) => setDraft({ ...draft, conditions: event.target.value })} /></Field>
          <Field label="Плюсы"><textarea className={textareaClass} value={draft.advantages} onChange={(event) => setDraft({ ...draft, advantages: event.target.value })} /></Field>
          <Field label="Риски"><textarea className={textareaClass} value={draft.risks} onChange={(event) => setDraft({ ...draft, risks: event.target.value })} /></Field>
          <div className="lg:col-span-2"><Field label="Финансовое влияние"><textarea className={textareaClass} value={draft.financialImpact} onChange={(event) => setDraft({ ...draft, financialImpact: event.target.value })} /></Field></div>
          <div className="flex items-end"><Button onClick={createScenario}><Plus aria-hidden="true" />Создать сценарий</Button></div>
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {launchScenarios.map((scenario) => (
          <ScenarioCard
            key={scenario.id}
            scenario={scenario}
            onUpdate={updateLaunchScenario}
            onActivate={setActiveLaunchScenario}
            onMemo={createMemoFromLaunchScenario}
            onAction={createActionFromLaunchScenario}
            onForward={(id) => forwardToClient("launch_scenario", id)}
            onCommunication={(id) => createCommunicationForSource("launch_scenario", id)}
          />
        ))}
      </div>
    </>
  );
}

function ScenarioCard({
  scenario,
  onUpdate,
  onActivate,
  onMemo,
  onAction,
  onForward,
  onCommunication
}: {
  scenario: LaunchScenario;
  onUpdate: (id: string, patch: Partial<LaunchScenario>) => void;
  onActivate: (id: string) => void;
  onMemo: (id: string) => unknown;
  onAction: (id: string) => unknown;
  onForward: (id: string) => void;
  onCommunication: (id: string) => unknown;
}) {
  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap gap-2">
            <Badge tone={scenario.isActive ? "success" : "neutral"}>{scenario.isActive ? "Активный" : scenario.status}</Badge>
            <Badge tone={scenario.forwardedToClient ? "warning" : "neutral"}>{scenario.clientStatus || "Не передано"}</Badge>
          </div>
          <h3 className="mt-2 text-xl font-semibold">{scenario.name}</h3>
        </div>
        <Button variant="secondary" onClick={() => onActivate(scenario.id)}>Выбрать активным</Button>
      </div>
      <div className="mt-4 grid gap-3">
        <Field label="Название"><input className={inputClass} value={scenario.name} onChange={(event) => onUpdate(scenario.id, { name: event.target.value })} /></Field>
        <Field label="Описание"><textarea className={textareaClass} value={scenario.description} onChange={(event) => onUpdate(scenario.id, { description: event.target.value })} /></Field>
        <Field label="Условия применения"><textarea className={textareaClass} value={scenario.conditions} onChange={(event) => onUpdate(scenario.id, { conditions: event.target.value })} /></Field>
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Плюсы"><textarea className={textareaClass} value={scenario.advantages} onChange={(event) => onUpdate(scenario.id, { advantages: event.target.value })} /></Field>
          <Field label="Риски"><textarea className={textareaClass} value={scenario.risks} onChange={(event) => onUpdate(scenario.id, { risks: event.target.value })} /></Field>
        </div>
        <Field label="Финансовое влияние"><textarea className={textareaClass} value={scenario.financialImpact} onChange={(event) => onUpdate(scenario.id, { financialImpact: event.target.value })} /></Field>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => onForward(scenario.id)}><SendToBack aria-hidden="true" />Передать заказчику</Button>
        <Button variant="secondary" onClick={() => onCommunication(scenario.id)}><MailPlus aria-hidden="true" />Письмо заказчику</Button>
        <Button variant="secondary" onClick={() => onMemo(scenario.id)}><FileText aria-hidden="true" />Служебная записка</Button>
        <Button variant="secondary" onClick={() => onAction(scenario.id)}>Поручение</Button>
        {scenario.linkedMemoId ? <Link className="inline-flex min-h-9 items-center rounded-md border border-border px-3 py-2 text-sm font-medium" href={`/memos/${scenario.linkedMemoId}`}>Открыть записку</Link> : null}
      </div>
      <div className="mt-4">
        <ClientActions sourceType="launch_scenario" sourceId={scenario.id} />
      </div>
    </Card>
  );
}
