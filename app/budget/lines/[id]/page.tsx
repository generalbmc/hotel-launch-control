import { BudgetLineDetailPage } from "@/components/budget-pages";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BudgetLineDetailPage id={id} />;
}
