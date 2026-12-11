import { requireTeacherWithSubscription } from '@/lib/teacher-page-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TimelinePageClient } from '@/components/teacher/TimelinePageClient';

export default async function TimelinePage() {
  await requireTeacherWithSubscription();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Ödev Zaman Çizelgesi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Tüm öğrencilerinizin ödevlerini zaman çizelgesinde görün
          </p>
        </div>

        <TimelinePageClient />
      </div>
    </DashboardLayout>
  );
}

