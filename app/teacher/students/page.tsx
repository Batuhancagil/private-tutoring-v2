import { requireTeacherWithSubscription } from '@/lib/teacher-page-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { StudentsPageClient } from '@/components/teacher/StudentsPageClient';

export default async function StudentsPage() {
  await requireTeacherWithSubscription();

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Student Management
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Create and manage student accounts
          </p>
        </div>

        <StudentsPageClient />
      </div>
    </DashboardLayout>
  );
}




