"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import { useReadonlyMode } from "@/lib/readonly";

export function Button({
  className,
  variant = "primary",
  "data-readonly-safe": readonlySafe,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  "data-readonly-safe"?: string;
}) {
  const readonly = useReadonlyMode();

  if (readonly && readonlySafe !== "true") {
    return null;
  }

  return (
    <button
      className={cn(
        "inline-flex min-h-9 max-w-full items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium leading-tight transition disabled:cursor-not-allowed disabled:opacity-55",
        variant === "primary" && "bg-primary text-primary-foreground hover:bg-[#174b3a]",
        variant === "secondary" && "border border-border bg-surface hover:bg-surface-muted",
        variant === "ghost" && "hover:bg-surface-muted",
        variant === "danger" && "bg-danger text-white hover:bg-[#8f1d14]",
        className
      )}
      data-readonly-safe={readonlySafe}
      {...props}
    />
  );
}

export function LinkButton({
  className,
  variant = "primary",
  ...props
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
  variant?: "primary" | "secondary" | "ghost";
}) {
  return (
    <a
      className={cn(
        "inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition",
        variant === "primary" && "bg-primary text-primary-foreground hover:bg-[#174b3a]",
        variant === "secondary" && "border border-border bg-surface hover:bg-surface-muted",
        variant === "ghost" && "hover:bg-surface-muted",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "success" | "warning" | "danger" | "critical";
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-medium leading-tight",
        tone === "neutral" && "border-border bg-surface-muted text-foreground",
        tone === "success" && "border-emerald-200 bg-emerald-50 text-success",
        tone === "warning" && "border-amber-300 bg-amber-50 text-[#92400e]",
        tone === "danger" && "border-orange-300 bg-orange-50 text-[#c2410c]",
        tone === "critical" && "border-red-300 bg-red-100 text-danger",
        className
      )}
      {...props}
    />
  );
}

export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <section className={cn("min-w-0 rounded-md border border-border bg-surface shadow-sm", className)} {...props} />;
}

export function PageLayout({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("grid gap-5", className)} {...props} />;
}

export function KpiCard({ label, value, href, tone = "neutral" }: { label: string; value: React.ReactNode; href?: string; tone?: "neutral" | "success" | "warning" | "danger" }) {
  const className = cn(
    "block h-full rounded-md border bg-surface p-3 shadow-sm transition",
    href && "hover:-translate-y-0.5 hover:shadow-md",
    tone === "neutral" && "border-border",
    tone === "success" && "border-emerald-200",
    tone === "warning" && "border-amber-200",
    tone === "danger" && "border-red-200"
  );
  const content = (
    <>
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 break-words text-xl font-semibold">{value}</p>
    </>
  );
  return href ? <Link href={href} className={className}>{content}</Link> : <div className={className}>{content}</div>;
}

export function MoneyValue({ value }: { value: number }) {
  return <span className="tabular-nums">{new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB", maximumFractionDigits: 0 }).format(value)}</span>;
}

export function EmptyState({
  title,
  description,
  action
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-6 text-center">
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="mx-auto mt-2 max-w-2xl text-sm leading-6 text-muted">{description}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </Card>
  );
}

export function EntityActionsMenu({ children, label = "Действия" }: { children: React.ReactNode; label?: string }) {
  return (
    <details className="relative inline-block">
      <summary className="inline-flex min-h-9 cursor-pointer list-none items-center justify-center rounded-md border border-border bg-white px-3 py-2 text-sm font-semibold text-[#163126] hover:bg-[#f4f1e8]">
        {label}
      </summary>
      <div className="absolute right-0 z-20 mt-2 grid min-w-[240px] gap-2 rounded-md border border-border bg-white p-2 shadow-lg">
        {children}
      </div>
    </details>
  );
}

export function NextStepsPanel({ steps }: { steps: Array<{ title: string; description: string; href: string; tone?: "neutral" | "warning" | "danger" }> }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-lg font-semibold">Следующие шаги руководителя открытия</h3>
        <Badge tone={steps.length ? "warning" : "success"}>{steps.length || "готово"}</Badge>
      </div>
      <div className="mt-4 grid gap-3">
        {steps.length ? steps.map((step) => (
          <Link
            key={step.title}
            href={step.href}
            aria-label={`${step.title}: открыть следующий шаг`}
            className="cursor-pointer rounded-md border border-border bg-white p-3 transition hover:-translate-y-0.5 hover:bg-[#f4f1e8] hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold">{step.title}</p>
                <p className="mt-1 text-sm leading-5 text-muted">{step.description}</p>
              </div>
              <Badge tone={step.tone ?? "neutral"}>открыть</Badge>
            </div>
          </Link>
        )) : <p className="text-sm text-muted">Критичных следующих шагов нет. Можно готовить очередной отчёт или совещание.</p>}
      </div>
    </Card>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm font-medium">
      <span>{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "min-h-10 rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15";

export const textareaClass =
  "min-h-24 rounded-md border border-border bg-white px-3 py-2 text-sm outline-none transition placeholder:text-muted focus:border-primary focus:ring-2 focus:ring-primary/15";
