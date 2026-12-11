'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChartColumn,
  ClipboardList,
  CreditCard,
  GraduationCap,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { JWTPayload } from '@/lib/auth';
import { LogoutButton } from '@/components/LogoutButton';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

interface NavigationProps {
  user: JWTPayload | null;
}

type NavLink = { href: string; label: string; icon: LucideIcon };

const ROLE_LABELS: Record<string, string> = {
  SUPERADMIN: 'Admin',
  TEACHER: 'Teacher',
  STUDENT: 'Student',
  PARENT: 'Parent',
};

export function Navigation({ user }: NavigationProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  if (!user) {
    return null;
  }

  const links = getRoleLinks(user.role);
  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const navList = (
    <ul className="space-y-1">
      {links.map(({ href, label, icon: Icon }) => {
        const active = isActive(href);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'group flex min-h-11 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              <Icon
                className={cn(
                  'h-[18px] w-[18px] shrink-0',
                  active ? 'text-primary' : 'text-muted-foreground group-hover:text-foreground'
                )}
                aria-hidden="true"
              />
              {label}
            </Link>
          </li>
        );
      })}
    </ul>
  );

  const userCard = (
    <div className="flex items-center gap-3 rounded-lg border border-sidebar-border bg-muted/50 p-2.5">
      <Avatar className="h-9 w-9">
        <AvatarFallback className="bg-primary text-sm font-semibold uppercase text-primary-foreground">
          {user.username.slice(0, 1)}
        </AvatarFallback>
      </Avatar>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-foreground">{user.username}</p>
        <p className="text-xs text-muted-foreground">{ROLE_LABELS[user.role] ?? user.role}</p>
      </div>
      <LogoutButton />
    </div>
  );

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[60] focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      {/* Desktop sidebar */}
      <aside
        className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-sidebar-border bg-sidebar px-3 py-4 lg:flex"
        aria-label="Main navigation"
      >
        <Brand />
        <nav className="mt-6 flex-1 overflow-y-auto">{navList}</nav>
        {userCard}
      </aside>

      {/* Mobile top bar */}
      <header className="pt-safe px-safe sticky top-0 z-40 border-b bg-background/90 backdrop-blur lg:hidden">
        <div className="flex h-14 items-center justify-between">
        <Brand />
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-controls="mobile-menu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen(true)}
        >
          <span className="sr-only">Open menu</span>
          <Menu className="!size-5" aria-hidden="true" />
        </Button>
        </div>
      </header>

      {/* Mobile drawer */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" id="mobile-menu" className="flex w-72 max-w-[85%] flex-col overflow-y-auto px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))]">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Main navigation links</SheetDescription>
          <Brand />
          <nav className="mt-6 flex-1 overflow-y-auto" aria-label="Main navigation">
            {navList}
          </nav>
          {userCard}
        </SheetContent>
      </Sheet>
    </>
  );
}

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <GraduationCap className="h-[18px] w-[18px]" aria-hidden="true" />
      </span>
      <span className="text-base font-semibold tracking-tight text-foreground">Tutoring</span>
    </Link>
  );
}

function getRoleLinks(role: string): NavLink[] {
  switch (role) {
    case 'SUPERADMIN':
      return [
        { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/admin/teachers', label: 'Teachers', icon: Users },
        { href: '/admin/subscriptions', label: 'Subscriptions', icon: CreditCard },
        { href: '/admin/resources', label: 'Resources', icon: BookOpen },
      ];
    case 'TEACHER':
      return [
        { href: '/teacher/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/teacher/students', label: 'Students', icon: Users },
        { href: '/teacher/assignments', label: 'Assignments', icon: ClipboardList },
        { href: '/teacher/timeline', label: 'Timeline', icon: ChartColumn },
        { href: '/teacher/calendar', label: 'Calendar', icon: CalendarDays },
        { href: '/teacher/resources', label: 'Resources', icon: BookOpen },
        { href: '/teacher/messages', label: 'Messages', icon: MessageSquare },
      ];
    case 'STUDENT':
      // Progress logging lives on the dashboard; /student/log and /student/progress never existed (404)
      return [
        { href: '/student/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/student/messages', label: 'Messages', icon: MessageSquare },
      ];
    case 'PARENT':
      // Child progress lives on the dashboard; /parent/progress never existed (404)
      return [
        { href: '/parent/dashboard', label: 'Dashboard', icon: LayoutDashboard },
        { href: '/parent/messages', label: 'Messages', icon: MessageSquare },
      ];
    default:
      return [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }];
  }
}
