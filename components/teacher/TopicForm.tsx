'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Alert } from '@/components/ui/alert';

interface Topic {
  id?: string;
  name: string;
  lessonId: string;
}

interface TopicFormProps {
  topic?: Topic | null;
  lessonId: string;
  lessonIsGlobal?: boolean; // Indicates if the parent lesson is global
  onSuccess: () => void;
  onCancel: () => void;
}

export function TopicForm({
  topic,
  lessonId,
  lessonIsGlobal = false,
  onSuccess,
  onCancel,
}: TopicFormProps) {
  const [name, setName] = useState(topic?.name || '');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isEditMode = !!topic;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim()) {
      setError('Konu adı zorunludur');
      return;
    }

    try {
      setLoading(true);

      const url = isEditMode
        ? `/api/teacher/topics/${topic.id}`
        : '/api/teacher/topics';

      const method = isEditMode ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: name.trim(),
          lessonId: isEditMode ? topic.lessonId : lessonId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Konu kaydedilemedi');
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
        <CardTitle>{isEditMode ? 'Konuyu Düzenle' : 'Konu Oluştur'}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              {error}
            </Alert>
          )}

          {lessonIsGlobal && !isEditMode && (
            <div className="rounded-md bg-yellow-50 p-3 text-sm text-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-200 border border-yellow-200 dark:border-yellow-800">
              <p className="font-medium">⚠️ Genel ders altında konu oluşturuluyor</p>
              <p className="mt-1">
                Bu konu genel (hazır) bir dersin altında oluşturulacak. Tüm öğretmenler bu konuyu görebilecek ve kullanabilecek.
              </p>
            </div>
          )}

          <div>
            <Label htmlFor="name" required>
              Konu Adı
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

