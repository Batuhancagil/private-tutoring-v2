'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Teacher {
  id: string;
  username: string;
  createdAt: string;
  subscriptionStatus: 'active' | 'expired' | 'none';
  subscriptionEndDate: string | null;
}

interface TeacherListProps {
  onEdit: (teacher: Teacher) => void;
  onDelete: (teacher: Teacher) => void;
}

export function TeacherList({ onEdit, onDelete }: TeacherListProps) {
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('/api/admin/teachers');
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Öğretmenler alınamadı');
      }

      setTeachers(data.data || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Öğretmenler yüklenemedi'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getSubscriptionBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-medium text-green-800 dark:bg-green-900 dark:text-green-200">
            Aktif
          </span>
        );
      case 'expired':
        return (
          <span className="inline-flex items-center rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-800 dark:bg-red-900 dark:text-red-200">
            Süresi Doldu
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
            Yok
          </span>
        );
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            Öğretmenler yükleniyor...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center">
            <p className="text-red-600 dark:text-red-400 mb-4">{error}</p>
            <Button onClick={fetchTeachers}>Tekrar Dene</Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (teachers.length === 0) {
    return (
      <Card>
        <CardContent>
          <div className="py-8 text-center text-muted-foreground">
            <p className="mb-2">Öğretmen bulunamadı.</p>
            <p className="text-sm">Başlamak için ilk öğretmen hesabını oluşturun.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Öğretmenler</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Kullanıcı adı
                </TableHead>
                <TableHead>
                  Oluşturulma
                </TableHead>
                <TableHead>
                  Abonelik
                </TableHead>
                <TableHead className="text-right">
                  İşlemler
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {teachers.map((teacher) => (
                <TableRow
                  key={teacher.id}
                  
                >
                  <TableCell>
                    {teacher.username}
                  </TableCell>
                  <TableCell>
                    {formatDate(teacher.createdAt)}
                  </TableCell>
                  <TableCell>
                    {getSubscriptionBadge(teacher.subscriptionStatus)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onEdit(teacher)}
                      >
                        Düzenle
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        onClick={() => onDelete(teacher)}
                      >
                        Sil
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

