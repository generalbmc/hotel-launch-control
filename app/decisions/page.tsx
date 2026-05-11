import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function DecisionsPage() {
  const page = entityPages.decisions;
  return <EntityPage title={page.title} description={page.description} type="decision" />;
}
