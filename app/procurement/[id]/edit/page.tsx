import { EntityEditForm } from "@/components/entity-edit-form";

export default async function ProcurementEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntityEditForm id={id} type="procurement" backHref="/procurement" />;
}
