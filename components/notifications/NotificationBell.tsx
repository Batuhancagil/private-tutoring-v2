'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { AlertTriangle, Bell, Flame, Info, MessageSquare } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

interface AppNotification {
  id: string;
  type: string;
  severity: 'info' | 'warning' | 'critical';
  params: Record<string, string | number | string[]>;
  link: string;
}

const POLL_MS = 60_000;

/** Turkish copy for each notification type */
export function notificationText(n: AppNotification): string {
  const p = n.params;
  switch (n.type) {
    case 'unread_messages':
      return `${p.count} okunmamış mesajın var`;
    case 'log_reminder':
      return 'Bugün henüz soru girişi yapmadın';
    case 'streak_at_risk':
      return `${p.days} günlük serin bozulmasın: bugünkü girişini yap`;
    case 'open_alerts':
      return `${p.count} düşük doğruluk uyarısı açık`;
    case 'inactive_students': {
      const names = Array.isArray(p.names) ? p.names.join(', ') : '';
      return `${p.count} öğrenci dün giriş yapmadı${names ? `: ${names}` : ''}`;
    }
    case 'new_teacher_notes':
      return `Son 7 günde ${p.count} yeni öğretmen notu`;
    case 'subscription_expiring':
      return Number(p.days) === 0 ? 'Aboneliğin bugün bitiyor' : `Aboneliğin ${p.days} gün içinde bitiyor`;
    default:
      return 'Yeni bildirim';
  }
}

function NotificationIcon({ n }: { n: AppNotification }) {
  const cls = cn(
    'mt-0.5 h-4 w-4 shrink-0',
    n.severity === 'critical' ? 'text-destructive' : n.severity === 'warning' ? 'text-warning' : 'text-primary'
  );
  if (n.type === 'unread_messages') return <MessageSquare className={cls} aria-hidden="true" />;
  if (n.type === 'streak_at_risk') return <Flame className={cls} aria-hidden="true" />;
  if (n.severity === 'info') return <Info className={cls} aria-hidden="true" />;
  return <AlertTriangle className={cls} aria-hidden="true" />;
}

export function NotificationBell() {
  const [items, setItems] = useState<AppNotification[]>([]);
  const pathname = usePathname();

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json();
      setItems(data.data?.items ?? []);
    } catch {
      // offline or transient: keep the last list
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') load();
    }, POLL_MS);
    const onVisible = () => document.visibilityState === 'visible' && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [load]);

  // Refresh after navigation (e.g. after reading messages or logging progress)
  useEffect(() => {
    load();
  }, [pathname, load]);

  const count = items.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" aria-label={`Bildirimler (${count})`}>
          <Bell className="!size-5" aria-hidden="true" />
          {count > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white">
              {count > 9 ? '9+' : count}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Bildirimler</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {count === 0 ? (
          <p className="px-2 py-3 text-sm text-muted-foreground">Yeni bildirim yok.</p>
        ) : (
          items.map((n) => (
            <DropdownMenuItem key={n.id} asChild>
              <Link href={n.link} className="flex cursor-pointer items-start gap-2 whitespace-normal">
                <NotificationIcon n={n} />
                <span className="text-sm">{notificationText(n)}</span>
              </Link>
            </DropdownMenuItem>
          ))
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
