import { MeetingMinutesDetail } from "@/components/meeting-minutes-detail";

export default async function MeetingMinutesDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <MeetingMinutesDetail id={id} />;
}
