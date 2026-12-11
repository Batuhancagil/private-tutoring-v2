import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { AdminResourcesPageClient } from '@/components/admin/AdminResourcesPageClient';

export default async function AdminResourcesPage() {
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
            Hazır Kaynak Kütüphanesi
          </h1>
          <p className="mt-2 text-muted-foreground">
            Tüm öğretmenlerin erişebildiği genel kaynakları oluşturun ve yönetin
          </p>
        </div>

        <AdminResourcesPageClient />
      </div>
    </DashboardLayout>
  );
}


