import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function ProcurementPage() {
  const page = entityPages.procurement;
  return <EntityPage title={page.title} description={page.description} type="procurement" />;
}
