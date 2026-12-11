import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { TeachersPageClient } from '@/components/admin/TeachersPageClient';

export default async function TeachersPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect('/login');
  }

  if (user.role !== 'SUPERADMIN') {
    redirect(getDashboardUrl(user.role));
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Teacher Management
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-400">
            Create and manage teacher accounts
          </p>
        </div>

        <TeachersPageClient />
      </div>
    </DashboardLayout>
  );
}

