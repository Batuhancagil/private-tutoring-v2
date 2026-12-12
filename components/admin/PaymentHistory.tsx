'use client';

import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

interface Payment {
  id: string;
  subscriptionId: string;
  subscription?: {
    id: string;
    teacher: {
      id: string;
      username: string;
    };
  };
  amount: string;
  paymentDate: string;
  notes: string | null;
  createdAt: string;
}

interface PaymentHistoryProps {
  payments: Payment[];
  subscriptionId?: string; // Optional filter by subscription
}

export function PaymentHistory({ payments, subscriptionId }: PaymentHistoryProps) {
  const formatCurrency = (amount: string) => {
    const num = parseFloat(amount);
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('tr-TR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate total
  const totalAmount = payments.reduce((sum, payment) => {
    return sum + parseFloat(payment.amount);
  }, 0);

  // Filter payments if subscriptionId provided
  const filteredPayments = subscriptionId
    ? payments.filter((p) => p.subscriptionId === subscriptionId)
    : payments;

  if (filteredPayments.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Ödeme Geçmişi</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>Henüz ödeme kaydı yok.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Ödeme Geçmişi</CardTitle>
          {filteredPayments.length > 0 && (
            <div className="text-sm font-semibold text-foreground/80">
              Toplam: {formatCurrency(totalAmount.toString())}
            </div>
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                {!subscriptionId && (
                  <TableHead>
                    Öğretmen
                  </TableHead>
                )}
                <TableHead>
                  Tarih
                </TableHead>
                <TableHead>
                  Tutar
                </TableHead>
                <TableHead>
                  Notlar
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPayments.map((payment) => (
                <TableRow
                  key={payment.id}
                  
                >
                  {!subscriptionId && (
                    <TableCell>
                      {payment.subscription?.teacher.username || 'N/A'}
                    </TableCell>
                  )}
                  <TableCell>
                    {formatDate(payment.paymentDate)}
                  </TableCell>
                  <TableCell>
                    {formatCurrency(payment.amount)}
                  </TableCell>
                  <TableCell>
                    {payment.notes || '-'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            {filteredPayments.length > 0 && (
              <TableFooter>
                <TableRow className="border-t-2 font-semibold">
                  {!subscriptionId && <TableCell></TableCell>}
                  <TableCell>Toplam</TableCell>
                  <TableCell>
                    {formatCurrency(totalAmount.toString())}
                  </TableCell>
                  <TableCell></TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}

