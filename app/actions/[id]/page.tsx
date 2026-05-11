import { ActionDetail } from "@/components/action-detail";

export default async function ActionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ActionDetail id={id} />;
}
