import { ReactNode } from 'react';
import { getCurrentUser } from '@/lib/auth-helpers';
import { Navigation } from '@/components/layout/Navigation';

interface DashboardLayoutProps {
  children: ReactNode;
}

export async function DashboardLayout({ children }: DashboardLayoutProps) {
  const user = await getCurrentUser();

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <Navigation user={user} />
      <div className={user ? 'lg:pl-64' : undefined}>
        <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10" role="main">
          {children}
        </main>
      </div>
    </div>
  );
}
