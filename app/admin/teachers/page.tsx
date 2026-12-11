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
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Öğretmen Yönetimi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Öğretmen hesaplarını oluşturun ve yönetin
          </p>
        </div>

        <TeachersPageClient />
      </div>
    </DashboardLayout>
  );
}

