import { ActionForm } from "@/components/action-form";

export default async function ActionEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActionForm id={id} />;
}
