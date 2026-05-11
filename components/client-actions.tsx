"use client";

import Link from "next/link";
import { MailPlus, SendToBack } from "lucide-react";
import { Button } from "@/components/ui";
import { useStore } from "@/lib/store";
import type { ClientSourceType } from "@/lib/client-communications";

export function ClientActions({ sourceType, sourceId }: { sourceType: ClientSourceType; sourceId: string }) {
  const { forwardToClient, createCommunicationForSource } = useStore();

  return (
    <>
      <Button variant="secondary" onClick={() => forwardToClient(sourceType, sourceId)}>
        <SendToBack aria-hidden="true" />
        Передать заказчику
      </Button>
      <Button variant="secondary" onClick={() => createCommunicationForSource(sourceType, sourceId)}>
        <MailPlus aria-hidden="true" />
        Сформировать письмо заказчику
      </Button>
      <Link href="/client-portal" className="inline-flex min-h-9 items-center justify-center rounded-md border border-border bg-surface px-3 py-2 text-sm font-medium leading-tight hover:bg-surface-muted">
        Окно заказчика
      </Link>
    </>
  );
}
