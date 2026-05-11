import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function BudgetChangesPage() {
  const page = entityPages["budget-changes"];
  return <EntityPage title={page.title} description={page.description} type="budget-change" />;
}
