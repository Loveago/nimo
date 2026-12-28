import DashboardLayout from "@/app/dashboard/layout";
import DashboardPage from "@/app/dashboard/page";

export const dynamic = "force-dynamic";

export default async function HomeDashboardPage() {
  return (
    <DashboardLayout>
      <DashboardPage />
    </DashboardLayout>
  );
}
