import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function BlockersPage() {
  const page = entityPages.blockers;
  return <EntityPage title={page.title} description={page.description} type="blocker" />;
}
