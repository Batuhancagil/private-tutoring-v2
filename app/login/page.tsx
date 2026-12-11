'use client';

import { useState, FormEvent, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { BellRing, CircleAlert, ClipboardCheck, GraduationCap, Loader2, Users } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || 'Login failed');
        setLoading(false);
        return;
      }

      // Redirect to role-specific dashboard or original destination
      const redirectParam = searchParams.get('redirect');
      // Only allow same-origin relative paths (prevents open redirects like //evil.com)
      const redirect =
        redirectParam && redirectParam.startsWith('/') && !redirectParam.startsWith('//')
          ? redirectParam
          : null;
      if (redirect) {
        router.push(redirect);
      } else if (data.user?.role) {
        // Map role to dashboard URL
        const roleDashboardMap: Record<string, string> = {
          SUPERADMIN: '/admin/dashboard',
          TEACHER: '/teacher/dashboard',
          STUDENT: '/student/dashboard',
          PARENT: '/parent/dashboard',
        };
        const dashboardUrl = roleDashboardMap[data.user.role] || '/dashboard';
        router.push(dashboardUrl);
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen bg-background">
      {/* Brand panel */}
      <div className="relative hidden w-1/2 overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-violet-400/30 blur-3xl" />
        <div className="relative flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15 ring-1 ring-white/25 backdrop-blur">
            <GraduationCap className="h-6 w-6" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight">Tutoring</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-tight tracking-tight">
            Every question logged, every student on track.
          </h1>
          <p className="mt-4 text-lg text-primary-foreground/80">
            Assignments, daily progress, accuracy alerts and parent updates in one place.
          </p>
        </div>
        <div className="relative grid grid-cols-3 gap-4 text-sm">
          {FEATURES.map(({ title, text, icon: Icon }) => (
            <div key={title} className="rounded-xl bg-white/10 p-4 ring-1 ring-white/15 backdrop-blur">
              <Icon className="mb-3 h-5 w-5 text-primary-foreground/90" aria-hidden="true" />
              <p className="font-semibold">{title}</p>
              <p className="mt-1 text-primary-foreground/75">{text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Form panel */}
      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-10 flex items-center gap-3 lg:hidden">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <GraduationCap className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight">Tutoring</span>
          </div>

          <Card className="p-0 shadow-md">
            <CardHeader className="mb-0 p-6 pb-2">
              <CardTitle className="text-2xl">Welcome back</CardTitle>
              <CardDescription>Sign in to continue to your dashboard.</CardDescription>
            </CardHeader>
            <CardContent className="p-6 pt-4">
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    required
                    placeholder="your.username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    disabled={loading}
                  />
                </div>
                <div>
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    name="password"
                    type="password"
                    autoComplete="current-password"
                    required
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                  />
                </div>

                {error && (
                  <Alert variant="destructive">
                    <CircleAlert className="h-4 w-4" aria-hidden="true" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                <Button type="submit" disabled={loading} className="w-full">
                  {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {loading ? 'Signing in…' : 'Sign in'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            <a href="/privacy" className="hover:text-foreground">Privacy</a>
            <span className="mx-2">·</span>
            <a href="/terms" className="hover:text-foreground">Terms</a>
          </p>
        </div>
      </div>
    </div>
  );
}

const FEATURES = [
  { title: 'Daily logs', text: 'Students track questions solved', icon: ClipboardCheck },
  { title: 'Smart alerts', text: 'Spot low accuracy early', icon: BellRing },
  { title: 'Parent view', text: 'Families see real progress', icon: Users },
];

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    }>
      <LoginForm />
    </Suspense>
  );
}

