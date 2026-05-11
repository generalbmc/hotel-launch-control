import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function RisksPage() {
  const page = entityPages.risks;
  return <EntityPage title={page.title} description={page.description} type="risk" />;
}
