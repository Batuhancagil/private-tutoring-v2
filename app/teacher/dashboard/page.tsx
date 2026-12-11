import { requireTeacherWithSubscription } from '@/lib/teacher-page-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TeacherDashboardClient } from '@/components/teacher/TeacherDashboardClient';
import { ThresholdConfig } from '@/components/teacher/ThresholdConfig';

export default async function TeacherDashboardPage() {
  await requireTeacherWithSubscription();

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Teacher Dashboard
          </h1>
          <p className="mt-1 sm:mt-2 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Manage students, create assignments, and track progress
          </p>
        </div>

        <TeacherDashboardClient />

        {/* Threshold Configuration */}
        <ThresholdConfig />
      </div>
    </DashboardLayout>
  );
}

