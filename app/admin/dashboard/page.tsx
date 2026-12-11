import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export default async function AdminDashboardPage() {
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
            Süper Yönetici Paneli
          </h1>
          <p className="mt-2 text-muted-foreground">
            Öğretmenleri, abonelikleri ve sistem ayarlarını yönetin
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Öğretmenler</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Öğretmen hesaplarını ve yetkilerini yönetin</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Abonelikler</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Abonelikleri ve ödemeleri yönetin</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sistem Ayarları</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">Sistem genelindeki ayarları yapılandırın</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}

