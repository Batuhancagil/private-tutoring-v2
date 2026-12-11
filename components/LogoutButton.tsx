'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const handleLogout = async () => {
    setLoading(true);
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
      router.push('/login');
      router.refresh();
    } catch (error) {
      console.error('Logout error:', error);
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      onClick={handleLogout}
      disabled={loading}
      title="Çıkış yap"
      className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
    >
      <span className="sr-only">{loading ? 'Çıkış yapılıyor…' : 'Çıkış yap'}</span>
      <LogOut aria-hidden="true" />
    </Button>
  );
}
