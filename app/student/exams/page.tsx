import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ExamsPanel } from '@/components/exams/ExamsPanel';

export default async function StudentExamsPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  if (user.role !== 'STUDENT') redirect(getDashboardUrl(user.role));

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Denemelerim</h1>
          <p className="mt-1 text-muted-foreground">TYT, AYT, LGS ve diğer deneme sonuçların</p>
        </div>
        <ExamsPanel apiBase="/api/student/exams" />
      </div>
    </DashboardLayout>
  );
}
