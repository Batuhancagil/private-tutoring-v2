import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { SubscriptionsPageClient } from '@/components/admin/SubscriptionsPageClient';

export default async function SubscriptionsPage() {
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
            Abonelik Yönetimi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Öğretmen aboneliklerini oluşturun ve yönetin
          </p>
        </div>

        <SubscriptionsPageClient />
      </div>
    </DashboardLayout>
  );
}

