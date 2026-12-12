import { redirect } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth-helpers';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { ChangePasswordForm } from '@/components/account/ChangePasswordForm';

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Yönetici',
  TEACHER: 'Öğretmen',
  STUDENT: 'Öğrenci',
  PARENT: 'Veli',
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Hesabım</h1>
          <p className="mt-1 text-muted-foreground">
            {user.username} · {ROLE_LABELS[user.role] ?? user.role}
          </p>
        </div>
        <ChangePasswordForm />
      </div>
    </DashboardLayout>
  );
}
