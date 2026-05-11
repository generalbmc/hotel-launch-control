import { LaunchNeedEditPage } from "@/components/launch-needs-pages";

export default async function LaunchNeedEditRoutePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <LaunchNeedEditPage id={id} />;
}
