'use client';

import { useState, FormEvent, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Alert } from '@/components/ui/alert';

interface Subscription {
  id?: string;
  teacherId: string;
  startDate: string;
  endDate: string;
}

interface Teacher {
  id: string;
  username: string;
}

interface SubscriptionFormProps {
  subscription?: Subscription | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function SubscriptionForm({
  subscription,
  onSuccess,
  onCancel,
}: SubscriptionFormProps) {
  const [teacherId, setTeacherId] = useState(subscription?.teacherId || '');
  const [startDate, setStartDate] = useState(
    subscription?.startDate ? new Date(subscription.startDate).toISOString().split('T')[0] : ''
  );
  const [endDate, setEndDate] = useState(
    subscription?.endDate ? new Date(subscription.endDate).toISOString().split('T')[0] : ''
  );
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingTeachers, setLoadingTeachers] = useState(true);

  const isEditMode = !!subscription;

  // Fetch teachers list
  useEffect(() => {
    async function fetchTeachers() {
      try {
        const response = await fetch('/api/admin/teachers');
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Öğretmenler alınamadı');
        }

        setTeachers(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Öğretmenler yüklenemedi');
      } finally {
        setLoadingTeachers(false);
      }
    }

    fetchTeachers();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!teacherId) {
      setError('Öğretmen zorunludur');
      return;
    }

    if (!startDate) {
      setError('Başlangıç tarihi zorunludur');
      return;
    }

    if (!endDate) {
      setError('Bitiş tarihi zorunludur');
      return;
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      setError('Geçersiz tarih biçimi');
      return;
    }

    if (end <= start) {
      setError('Bitiş tarihi başlangıç tarihinden sonra olmalı');
      return;
    }

    try {
      setLoading(true);

      const url = isEditMode
        ? `/api/admin/subscriptions/${subscription.id}`
        : '/api/admin/subscriptions';

      const method = isEditMode ? 'PUT' : 'POST';

      const body: any = {
        teacherId,
        startDate: start.toISOString(),
        endDate: end.toISOString(),
      };

      // For updates, only send changed fields
      if (isEditMode) {
        const updateBody: any = {};
        if (startDate !== subscription.startDate) {
          updateBody.startDate = start.toISOString();
        }
        if (endDate !== subscription.endDate) {
          updateBody.endDate = end.toISOString();
        }
        // Note: teacherId cannot be changed (unique constraint)
        Object.assign(body, updateBody);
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
        throw new Error(data.error || 'Abonelik kaydedilemedi');
      }

      // Success - reset form and call callback
      setTeacherId('');
      setStartDate('');
      setEndDate('');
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
        <CardTitle>{isEditMode ? 'Aboneliği Düzenle' : 'Abonelik Oluştur'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              {error}
            </Alert>
          )}

          <div>
            <Label htmlFor="teacherId" required>
              Öğretmen
            </Label>
            <NativeSelect
              id="teacherId"
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              disabled={loading || loadingTeachers || isEditMode}
              required
            >
              <option value="">Bir öğretmen seçin</option>
              {teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>
                  {teacher.username}
                </option>
              ))}
            </NativeSelect>
            {isEditMode && (
              <p className="mt-1 text-sm text-muted-foreground">
                Mevcut aboneliklerde öğretmen değiştirilemez
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="startDate" required>
              Başlangıç Tarihi
            </Label>
            <Input
              id="startDate"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              disabled={loading}
              required
            />
          </div>

          <div>
            <Label htmlFor="endDate" required>
              Bitiş Tarihi
            </Label>
            <Input
              id="endDate"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              min={startDate || undefined}
              disabled={loading}
              required
            />
            {startDate && endDate && new Date(endDate) <= new Date(startDate) && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                Bitiş tarihi başlangıç tarihinden sonra olmalı
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              İptal
            </Button>
            <Button type="submit" disabled={loading || loadingTeachers}>
              {loading ? 'Saving...' : isEditMode ? 'Güncelle' : 'Oluştur'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

