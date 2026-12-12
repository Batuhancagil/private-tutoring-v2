import { requireTeacherWithSubscription } from '@/lib/teacher-page-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TemplatesPageClient } from '@/components/teacher/TemplatesPageClient';

export default async function TemplatesPage() {
  await requireTeacherWithSubscription();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">Plan Şablonları</h1>
          <p className="mt-2 text-muted-foreground">
            Hazır çalışma planlarını kaydedin, öğrencilere toplu uygulayın veya bir planı kopyalayın
          </p>
        </div>
        <TemplatesPageClient />
      </div>
    </DashboardLayout>
  );
}
