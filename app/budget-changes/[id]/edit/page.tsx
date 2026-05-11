import { EntityEditForm } from "@/components/entity-edit-form";

export default async function BudgetChangeEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <EntityEditForm id={id} type="budget-change" backHref="/budget-changes" />;
}
