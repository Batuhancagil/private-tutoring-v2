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
      <div className={user ? 'pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] lg:pl-64' : 'pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)]'}>
        <main id="main-content" className="mx-auto max-w-7xl px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6 sm:px-6 sm:pt-8 lg:px-10 lg:pb-10 lg:pt-10" role="main">
          {children}
        </main>
      </div>
    </div>
  );
}
