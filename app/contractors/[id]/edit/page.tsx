import { EntityEditForm } from "@/components/entity-edit-form";

export default async function ContractorEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntityEditForm id={id} type="contractor-note" backHref="/contractors" />;
}
