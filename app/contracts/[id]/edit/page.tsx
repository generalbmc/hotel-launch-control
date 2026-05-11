import { EntityEditForm } from "@/components/entity-edit-form";

export default async function ContractEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntityEditForm id={id} type="contract" backHref="/contracts" />;
}
