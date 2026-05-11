import {
  Banknote,
  ClipboardCheck,
  ClipboardList,
  FileArchive,
  Home,
  ShieldAlert,
  WalletCards
} from "lucide-react";
import type { EntityType } from "@/lib/types";

export type EntityPage = {
  href: string;
  label: string;
  title: string;
  description: string;
  type?: EntityType;
};

export const navigation = [
  { href: "/dashboard", label: "Панель", icon: Home },
  { href: "/launch-needs", label: "Потребность запуска", icon: WalletCards },
  { href: "/budget/launch-summary", label: "Бюджет запуска", icon: Banknote },
  { href: "/meeting", label: "Совещание", icon: ClipboardList },
  { href: "/owner-actions", label: "Решения заказчика", icon: ClipboardCheck },
  { href: "/client-portal", label: "Окно заказчика", icon: ClipboardCheck },
  { href: "/data-health", label: "Качество данных", icon: ShieldAlert },
  { href: "/backup", label: "Резервная копия", icon: FileArchive }
];

export const entityPages: Record<string, EntityPage> = {
  blockers: {
    href: "/blockers",
    label: "Блокеры",
    title: "Блокеры открытия",
    description: "Критичные препятствия, которые могут сорвать дату запуска.",
    type: "blocker"
  },
  risks: {
    href: "/risks",
    label: "Риски",
    title: "Риски запуска",
    description: "Вероятные угрозы срокам, бюджету, сервису и репутации.",
    type: "risk"
  },
  decisions: {
    href: "/decisions",
    label: "Решения",
    title: "Решения заказчика",
    description: "Вопросы, по которым нужна позиция заказчика / собственника.",
    type: "decision"
  },
  "budget-changes": {
    href: "/budget-changes",
    label: "Бюджет",
    title: "Изменения бюджета",
    description: "Дополнительные расходы, экономии и изменения смет.",
    type: "budget-change"
  },
  documents: {
    href: "/documents",
    label: "Документы",
    title: "Документы",
    description: "Разрешения, регламенты, акты, инструкции и рабочие файлы.",
    type: "document"
  },
  contracts: {
    href: "/contracts",
    label: "Договоры",
    title: "Договоры",
    description: "Договорные риски, сроки подписания и закрывающие документы.",
    type: "contract"
  },
  procurement: {
    href: "/procurement",
    label: "Закупки",
    title: "Закупки и комплектация",
    description: "Поставки, комплектация номерного фонда и операционные закупки.",
    type: "procurement"
  },
  contractors: {
    href: "/contractors",
    label: "Подрядчики",
    title: "Подрядчики",
    description: "Замечания подрядчикам, зоны ответственности и контроль устранения.",
    type: "contractor-note"
  }
};
