import { DepartmentsPageContent } from "@/components/departments-page";

export default async function DepartmentsPage({
  searchParams
}: {
  searchParams: Promise<{ department?: string }>;
}) {
  const params = await searchParams;
  return <DepartmentsPageContent selectedDepartment={params.department ?? ""} />;
}
