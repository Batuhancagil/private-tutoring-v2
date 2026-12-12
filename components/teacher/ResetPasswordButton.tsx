'use client';

import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { passwordProblems } from '@/lib/password-messages';

/** Teacher sets a new password for one of their students or parents. */
export function ResetPasswordButton({
  userId,
  username,
  size = 'sm',
}: {
  userId: string;
  username: string;
  size?: 'sm' | 'default';
}) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const problems = password ? passwordProblems(password) : [];

  function close() {
    setOpen(false);
    setPassword('');
    setError(null);
    setDone(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (problems.length || !password) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/teacher/users/${userId}/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newPassword: password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.details?.join?.(', ') || data.error || 'Şifre sıfırlanamadı');
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Şifre sıfırlanamadı');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Button variant="outline" size={size} onClick={() => setOpen(true)}>
        <KeyRound aria-hidden="true" />
        Şifre Sıfırla
      </Button>
      <Dialog open={open} onOpenChange={(o) => (o ? setOpen(true) : close())}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Şifre Sıfırla</DialogTitle>
            <DialogDescription>{username} için yeni bir şifre belirleyin ve kendisiyle paylaşın.</DialogDescription>
          </DialogHeader>
          {done ? (
            <>
              <Alert variant="success">
                <AlertDescription>
                  Şifre güncellendi. Yeni şifre: <span className="font-mono font-semibold">{password}</span>
                </AlertDescription>
              </Alert>
              <DialogFooter>
                <Button onClick={close}>Kapat</Button>
              </DialogFooter>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor={`reset-${userId}`}>Yeni şifre</Label>
                <Input
                  id={`reset-${userId}`}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="off"
                  aria-invalid={problems.length > 0}
                />
                {problems.length > 0 && (
                  <ul className="space-y-0.5 text-sm text-destructive">
                    {problems.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                )}
              </div>
              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <DialogFooter>
                <Button type="button" variant="outline" onClick={close}>
                  İptal
                </Button>
                <Button type="submit" disabled={saving || !password || problems.length > 0}>
                  {saving ? 'Kaydediliyor...' : 'Şifreyi Değiştir'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
