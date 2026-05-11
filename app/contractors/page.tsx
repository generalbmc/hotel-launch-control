import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function ContractorsPage() {
  const page = entityPages.contractors;
  return <EntityPage title={page.title} description={page.description} type="contractor-note" />;
}
