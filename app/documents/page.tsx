import { EntityPage } from "@/components/entity-list";
import { entityPages } from "@/lib/navigation";

export default function DocumentsPage() {
  const page = entityPages.documents;
  return <EntityPage title={page.title} description={page.description} type="document" />;
}
