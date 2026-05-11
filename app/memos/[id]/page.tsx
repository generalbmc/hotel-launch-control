import { MemoDetail } from "@/components/memo-detail";

export default async function MemoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MemoDetail id={id} />;
}
