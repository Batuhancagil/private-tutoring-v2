'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';

interface Student {
  id?: string;
  username: string;
}

interface StudentFormProps {
  student?: Student | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function StudentForm({
  student,
  onSuccess,
  onCancel,
}: StudentFormProps) {
  const [username, setUsername] = useState(student?.username || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<string[]>([]);

  const isEditMode = !!student;

  const validatePassword = (pwd: string): string[] => {
    const errors: string[] = [];

    if (pwd.length < 8) {
      errors.push('Şifre en az 8 karakter olmalı');
    }

    if (!/[A-Z]/.test(pwd)) {
      errors.push('Şifre en az bir büyük harf içermeli');
    }

    if (!/[a-z]/.test(pwd)) {
      errors.push('Şifre en az bir küçük harf içermeli');
    }

    if (!/[0-9]/.test(pwd)) {
      errors.push('Şifre en az bir rakam içermeli');
    }

    return errors;
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (value) {
      const errors = validatePassword(value);
      setPasswordErrors(errors);
    } else {
      setPasswordErrors([]);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!username.trim()) {
      setError('Kullanıcı adı zorunludur');
      return;
    }

    if (!isEditMode && !password) {
      setError('Şifre zorunludur');
      return;
    }

    if (password && passwordErrors.length > 0) {
      setError('Lütfen şifre hatalarını düzeltin');
      return;
    }

    if (password && password !== confirmPassword) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    try {
      setLoading(true);

      const url = isEditMode
        ? `/api/teacher/students/${student.id}`
        : '/api/teacher/students';

      const method = isEditMode ? 'PUT' : 'POST';

      const body: { username: string; password?: string } = {
        username: username.trim(),
      };

      if (password) {
        body.password = password;
      }

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Öğrenci kaydedilemedi');
      }

      // Success - reset form and call callback
      setUsername('');
      setPassword('');
      setConfirmPassword('');
      setPasswordErrors([]);
      onSuccess();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEditMode ? 'Öğrenciyi Düzenle' : 'Öğrenci Oluştur'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              {error}
            </Alert>
          )}

          <div>
            <Label htmlFor="username" required>
              Kullanıcı adı
            </Label>
            <Input
              id="username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div>
            <Label htmlFor="password" required={!isEditMode}>
              {isEditMode ? 'Yeni Şifre (değiştirmemek için boş bırakın)' : 'Şifre'}
            </Label>
            <Input
              id="password"
              type="password"
              value={password}
              onChange={(e) => handlePasswordChange(e.target.value)}
              disabled={loading}
              required={!isEditMode}
            />
            {passwordErrors.length > 0 && (
              <ul className="mt-1 list-disc list-inside text-sm text-red-600 dark:text-red-400">
                {passwordErrors.map((err, idx) => (
                  <li key={idx}>{err}</li>
                ))}
              </ul>
            )}
          </div>

          {password && (
            <div>
              <Label htmlFor="confirmPassword" required>
                Şifre (Tekrar)
              </Label>
              <Input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={loading}
                required
              />
              {password && confirmPassword && password !== confirmPassword && (
                <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                  Şifreler eşleşmiyor
                </p>
              )}
            </div>
          )}

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              İptal
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Saving...' : isEditMode ? 'Güncelle' : 'Oluştur'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}







