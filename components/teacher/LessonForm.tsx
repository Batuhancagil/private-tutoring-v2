'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';

interface Lesson {
  id?: string;
  name: string;
}

interface LessonFormProps {
  lesson?: Lesson | null;
  onSuccess: () => void;
  onCancel: () => void;
}

export function LessonForm({
  lesson,
  onSuccess,
  onCancel,
}: LessonFormProps) {
  const [name, setName] = useState(lesson?.name || '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isEditMode = !!lesson;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Ders adı zorunludur');
      return;
    }

    try {
      setLoading(true);

      const url = isEditMode
        ? `/api/teacher/lessons/${lesson.id}`
        : '/api/teacher/lessons';

      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ders kaydedilemedi');
      }

      setName('');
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
        <CardTitle>{isEditMode ? 'Dersi Düzenle' : 'Ders Oluştur'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              {error}
            </Alert>
          )}

          <div>
            <Label htmlFor="name" required>
              Ders Adı
            </Label>
            <Input
              id="name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={loading}
              required
            />
          </div>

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

