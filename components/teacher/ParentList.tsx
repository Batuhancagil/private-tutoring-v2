'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { ResetPasswordButton } from './ResetPasswordButton';

interface Parent {
  id: string;
  username: string;
  createdAt: string;
}

interface ParentListProps {
  studentId: string;
  onParentRemoved?: () => void;
}

export function ParentList({ studentId, onParentRemoved }: ParentListProps) {
  const [parents, setParents] = useState<Parent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{
    open: boolean;
    parent: Parent | null;
  }>({ open: false, parent: null });

  useEffect(() => {
    fetchParents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

  const fetchParents = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/teacher/parents/students/${studentId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Veliler alınamadı');
      }

      setParents(data.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Veliler yüklenemedi'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (parent: Parent) => {
    try {
      const response = await fetch('/api/teacher/parents/assign', {
        method: 'DELETE',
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
        throw new Error(data.error || 'Veli kaldırılamadı');
      }

      // Refresh parent list
      fetchParents();
      if (onParentRemoved) {
        onParentRemoved();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Veli kaldırılamadı'
      );
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="py-4 text-center text-muted-foreground">
            Veliler yükleniyor...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <div className="py-4 text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={fetchParents}>Tekrar Dene</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (parents.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Bağlı Veliler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="py-4 text-center text-muted-foreground">
            <p>Bu öğrenciye bağlı veli yok.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Bağlı Veliler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {parents.map((parent) => (
              <div
                key={parent.id}
                className="flex items-center justify-between p-3 border border-border rounded-xl"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {parent.username}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Eklenme: {formatDate(parent.createdAt)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <ResetPasswordButton userId={parent.id} username={parent.username} />
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() =>
                      setDeleteConfirm({ open: true, parent })
                    }
                  >
                    Kaldır
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={deleteConfirm.open}
        onClose={() => setDeleteConfirm({ open: false, parent: null })}
        onConfirm={() => {
          if (deleteConfirm.parent) {
            handleRemove(deleteConfirm.parent);
          }
        }}
        title="Veliyi Kaldır"
        message={`${deleteConfirm.parent?.username} velisini bu öğrenciden kaldırmak istediğinize emin misiniz?`}
        confirmText="Kaldır"
        cancelText="İptal"
        variant="destructive"
      />
    </>
  );
}

