'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ParentForm } from './ParentForm';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect } from '@/components/ui/native-select';
import { Alert } from '@/components/ui/alert';

interface Parent {
  id: string;
  username: string;
}

interface ParentAssignmentProps {
  studentId: string;
  onAssigned?: () => void;
}

export function ParentAssignment({
  studentId,
  onAssigned,
}: ParentAssignmentProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showSelectForm, setShowSelectForm] = useState(false);
  const [availableParents, setAvailableParents] = useState<Parent[]>([]);
  const [selectedParentId, setSelectedParentId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (showSelectForm) {
      fetchAvailableParents();
    }
  }, [showSelectForm]);

  const fetchAvailableParents = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/teacher/parents');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Veliler alınamadı');
      }

      setAvailableParents(data.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Veliler yüklenemedi'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAssignExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!selectedParentId) {
      setError('Lütfen bir veli seçin');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/teacher/parents/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parentId: selectedParentId,
          studentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Veli bağlanamadı');
      }

      // Success - reset form and call callback
      setSelectedParentId('');
      setShowSelectForm(false);
      if (onAssigned) {
        onAssigned();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Bir hata oluştu. Lütfen tekrar deneyin.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleParentCreated = async (parent: Parent) => {
    // After creating parent, assign them to the student
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/teacher/parents/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          parentId: parent.id,
          studentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Veli bağlanamadı');
      }

      // Success - reset form and call callback
      setShowCreateForm(false);
      if (onAssigned) {
        onAssigned();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Veli bağlanamadı'
      );
    } finally {
      setLoading(false);
    }
  };

  if (showCreateForm) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Veli Oluştur ve Bağla</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              {error}
            </Alert>
          )}
          <ParentForm
            onSuccess={handleParentCreated}
            onCancel={() => {
              setShowCreateForm(false);
              setError(null);
            }}
          />
        </CardContent>
      </Card>
    );
  }

  if (showSelectForm) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Mevcut Veliyi Bağla</CardTitle>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-4">
              {error}
            </Alert>
          )}

          {loading && availableParents.length === 0 ? (
            <div className="py-4 text-center text-muted-foreground">
              Veliler yükleniyor...
            </div>
          ) : availableParents.length === 0 ? (
            <div className="py-4 text-center text-muted-foreground">
              <p className="mb-4">Uygun veli yok.</p>
              <Button onClick={() => {
                setShowSelectForm(false);
                setShowCreateForm(true);
              }}>
                Yeni Veli Oluştur
              </Button>
            </div>
          ) : (
            <form onSubmit={handleAssignExisting} className="space-y-4">
              <div>
                <Label htmlFor="parent" required>
                  Veli Seçin
                </Label>
                <NativeSelect
                  id="parent"
                  value={selectedParentId}
                  onChange={(e) => setSelectedParentId(e.target.value)}
                  disabled={loading}
                  required
                >
                  <option value="">-- Veli seçin --</option>
                  {availableParents.map((parent) => (
                    <option key={parent.id} value={parent.id}>
                      {parent.username}
                    </option>
                  ))}
                </NativeSelect>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setShowSelectForm(false);
                    setSelectedParentId('');
                    setError(null);
                  }}
                  disabled={loading}
                >
                  İptal
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? 'Assigning...' : 'Veli Bağla'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Veli Bağla</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="flex gap-3">
          <Button
            onClick={() => setShowCreateForm(true)}
            variant="outline"
          >
            Yeni Veli Oluştur
          </Button>
          <Button onClick={() => setShowSelectForm(true)}>
            Mevcut Veliyi Bağla
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

