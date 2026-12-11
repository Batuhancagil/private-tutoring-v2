import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TodaysAssignmentCard } from '@/components/student/TodaysAssignmentCard';
import { ProgressLogForm } from '@/components/student/ProgressLogForm';
import { OfflineIndicator } from '@/components/OfflineIndicator';
import { AchievementsCard } from '@/components/achievements/AchievementsCard';
import { WeeklySummaryCard } from '@/components/ai/WeeklySummaryCard';

export default async function StudentDashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'STUDENT') {
    redirect(getDashboardUrl(user.role));
  }

  return (
    <DashboardLayout>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Öğrenci Paneli
          </h1>
          <p className="mt-1 sm:mt-2 text-sm sm:text-base text-muted-foreground">
            Günlük ilerlemeni gir ve ödevlerini gör
          </p>
        </div>

        <TodaysAssignmentCard />
        <ProgressLogForm />
        <AchievementsCard url="/api/student/achievements" />
        <WeeklySummaryCard description="Geçen haftan nasıl geçti? Yapay zekâ ile hazırlanmış kısa bir özet" />
      </div>
      <OfflineIndicator />
    </DashboardLayout>
  );
}

