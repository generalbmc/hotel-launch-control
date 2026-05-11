import { LaunchNeedDetailPage } from "@/components/launch-needs-pages";

export default async function LaunchNeedDetailRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LaunchNeedDetailPage id={id} />;
}
