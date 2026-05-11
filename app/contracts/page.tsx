import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function ContractsPage() {
  const page = entityPages.contracts;
  return <EntityPage title={page.title} description={page.description} type="contract" />;
}
