'use client';

import { useState, FormEvent, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { NativeSelect } from '@/components/ui/native-select';
import { Textarea } from '@/components/ui/textarea';
import { Alert } from '@/components/ui/alert';

interface Payment {
  id?: string;
  subscriptionId: string;
  amount: number;
  paymentDate: string;
  notes?: string;
}

interface Subscription {
  id: string;
  teacherId: string;
  teacher: {
    id: string;
    username: string;
  };
  startDate: string;
  endDate: string;
}

interface PaymentFormProps {
  subscriptionId?: string; // Pre-select subscription if provided
  onSuccess: () => void;
  onCancel: () => void;
}

export function PaymentForm({
  subscriptionId: initialSubscriptionId,
  onSuccess,
  onCancel,
}: PaymentFormProps) {
  const [subscriptionId, setSubscriptionId] = useState(initialSubscriptionId || '');
  const [amount, setAmount] = useState('');
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [notes, setNotes] = useState('');
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSubscriptions, setLoadingSubscriptions] = useState(true);

  // Fetch subscriptions list
  useEffect(() => {
    async function fetchSubscriptions() {
      try {
        const response = await fetch('/api/admin/subscriptions');
        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Abonelikler alınamadı');
        }

        setSubscriptions(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Abonelikler yüklenemedi');
      } finally {
        setLoadingSubscriptions(false);
      }
    }

    fetchSubscriptions();
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!subscriptionId) {
      setError('Abonelik zorunludur');
      return;
    }

    if (!amount || parseFloat(amount) <= 0) {
      setError('Tutar 0\'dan büyük olmalı');
      return;
    }

    if (!paymentDate) {
      setError('Ödeme tarihi zorunludur');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch('/api/admin/payments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          subscriptionId,
          amount: parseFloat(amount),
          paymentDate,
          notes: notes.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Ödeme kaydedilemedi');
      }

      // Success - reset form and call callback
      setSubscriptionId(initialSubscriptionId || '');
      setAmount('');
      setPaymentDate(new Date().toISOString().split('T')[0]);
      setNotes('');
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
        <CardTitle>Ödeme Kaydet</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <Alert variant="destructive">
              {error}
            </Alert>
          )}

          <div>
            <Label htmlFor="subscriptionId" required>
              Abonelik
            </Label>
            <NativeSelect
              id="subscriptionId"
              value={subscriptionId}
              onChange={(e) => setSubscriptionId(e.target.value)}
              disabled={loading || loadingSubscriptions || !!initialSubscriptionId}
              required
            >
              <option value="">Bir abonelik seçin</option>
              {subscriptions.map((sub) => (
                <option key={sub.id} value={sub.id}>
                  {sub.teacher.username} ({new Date(sub.startDate).toLocaleDateString('tr-TR')} - {new Date(sub.endDate).toLocaleDateString('tr-TR')})
                </option>
              ))}
            </NativeSelect>
          </div>

          <div>
            <Label htmlFor="amount" required>
              Tutar
            </Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              disabled={loading}
              placeholder="0.00"
              required
            />
          </div>

          <div>
            <Label htmlFor="paymentDate" required>
              Ödeme Tarihi
            </Label>
            <Input
              id="paymentDate"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              disabled={loading}
              max={new Date().toISOString().split('T')[0]}
              required
            />
          </div>

          <div>
            <Label htmlFor="notes">
              Notlar (İsteğe bağlı)
            </Label>
            <Textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={loading}
              rows={3}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
              İptal
            </Button>
            <Button type="submit" disabled={loading || loadingSubscriptions}>
              {loading ? 'Saving...' : 'Ödeme Kaydet'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

