'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ExpirationWarning } from './ExpirationWarning';
import type { ExpirationInfo } from '@/lib/subscription-helpers';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Subscription {
  id: string;
  teacherId: string;
  teacher: {
    id: string;
    username: string;
  };
  startDate: string;
  endDate: string;
  status: 'active' | 'expired' | 'upcoming';
  expirationInfo?: ExpirationInfo;
  createdAt: string;
  updatedAt: string;
}

interface Payment {
  id: string;
  subscriptionId: string;
  amount: string;
}

interface SubscriptionListProps {
  subscriptions: Subscription[];
  payments?: Payment[];
  onEdit: (subscription: Subscription) => void;
  onDelete: (subscription: Subscription) => void;
  onRecordPayment: (subscriptionId: string) => void;
}

export function SubscriptionList({
  subscriptions,
  payments = [],
  onEdit,
  onDelete,
  onRecordPayment,
}: SubscriptionListProps) {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400';
      case 'expired':
        return 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400';
      case 'upcoming':
        return 'bg-accent text-accent-foreground';
      default:
        return 'bg-muted text-foreground';
    }
  };

  const getTotalPayments = (subscriptionId: string) => {
    return payments
      .filter((p) => p.subscriptionId === subscriptionId)
      .reduce((sum, p) => sum + parseFloat(p.amount), 0);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  if (subscriptions.length === 0) {
    return (
      <Card>
        <CardContent>
          <div className="text-center py-12 text-muted-foreground">
            <p className="mb-2">Abonelik bulunamadı.</p>
            <p className="text-sm">Başlamak için bir abonelik oluşturun.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Abonelikler</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  Öğretmen
                </TableHead>
                <TableHead>
                  Başlangıç Tarihi
                </TableHead>
                <TableHead>
                  Bitiş Tarihi
                </TableHead>
                <TableHead>
                  Durum
                </TableHead>
                <TableHead>
                  Ödemeler
                </TableHead>
                <TableHead className="text-right">
                  İşlemler
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {subscriptions.map((subscription) => (
                <TableRow
                  key={subscription.id}
                  
                >
                  <TableCell>
                    {subscription.teacher.username}
                  </TableCell>
                  <TableCell>
                    {formatDate(subscription.startDate)}
                  </TableCell>
                  <TableCell>
                    {formatDate(subscription.endDate)}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col gap-1">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                          subscription.status
                        )}`}
                      >
                        {subscription.status.charAt(0).toUpperCase() + subscription.status.slice(1)}
                      </span>
                      {subscription.expirationInfo && (
                        <ExpirationWarning
                          daysUntilExpiration={subscription.expirationInfo.daysUntilExpiration}
                          status={subscription.expirationInfo.status}
                        />
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    {formatCurrency(getTotalPayments(subscription.id))}
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        onClick={() => onRecordPayment(subscription.id)}
                        className="text-sm"
                      >
                        Ödeme
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => onEdit(subscription)}
                        className="text-sm"
                      >
                        Düzenle
                      </Button>
                      <Button
                        variant="destructive"
                        onClick={() => onDelete(subscription)}
                        className="text-sm"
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

