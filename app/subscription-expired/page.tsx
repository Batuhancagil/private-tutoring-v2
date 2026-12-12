import { redirect } from 'next/navigation';
import { getCurrentUser, getDashboardUrl } from '@/lib/auth-helpers';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { SubscriptionExpiredClient } from '@/components/SubscriptionExpiredClient';

export default async function SubscriptionExpiredPage() {
  const user = await getCurrentUser();

  // If not logged in, redirect to login
  if (!user) {
    redirect('/login');
  }

  // If not a teacher, redirect to their dashboard
  if (user.role !== 'TEACHER') {
    redirect(getDashboardUrl(user.role));
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/50 px-4">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-center text-red-600 dark:text-red-400">
            Aboneliğin Süresi Doldu
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="text-center space-y-2">
            <p className="text-foreground/80">
              Aboneliğinizin süresi doldu. Yenilemek için lütfen yöneticinizle iletişime geçin.
            </p>
            <p className="text-sm text-muted-foreground">
              Aboneliğiniz yenilendiğinde tüm özelliklere yeniden erişebileceksiniz.
            </p>
          </div>
          
          <SubscriptionExpiredClient />
        </CardContent>
      </Card>
    </div>
  );
}

