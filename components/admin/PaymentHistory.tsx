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
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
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
          <CardTitle>Payment History</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-muted-foreground">
            <p>No payments recorded yet.</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-center">
          <CardTitle>Payment History</CardTitle>
          {filteredPayments.length > 0 && (
            <div className="text-sm font-semibold text-foreground/80">
              Total: {formatCurrency(totalAmount.toString())}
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
                    Teacher
                  </TableHead>
                )}
                <TableHead>
                  Date
                </TableHead>
                <TableHead>
                  Amount
                </TableHead>
                <TableHead>
                  Notes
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
                  <TableCell>Total</TableCell>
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

