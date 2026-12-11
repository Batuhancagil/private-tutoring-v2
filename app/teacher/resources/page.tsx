import { requireTeacherWithSubscription } from '@/lib/teacher-page-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ResourcesPageClient } from '@/components/teacher/ResourcesPageClient';

export default async function ResourcesPage() {
  await requireTeacherWithSubscription();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Kaynak Yönetimi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Ders, konu ve kaynakları oluşturun ve yönetin
          </p>
        </div>

        <ResourcesPageClient />
      </div>
    </DashboardLayout>
  );
}

