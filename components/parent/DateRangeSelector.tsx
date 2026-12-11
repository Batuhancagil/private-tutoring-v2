'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { todayISO } from '@/lib/date-utils';

export type DateRangePreset = '7d' | '30d' | '90d' | 'all' | 'custom';

export interface DateRange {
  range: DateRangePreset;
  startDate?: string;
  endDate?: string;
}

interface DateRangeSelectorProps {
  onRangeChange: (range: DateRange) => void;
  loading?: boolean;
}

/**
 * DateRangeSelector Component
 * Allows parents to select date ranges for viewing historical progress data
 */
export function DateRangeSelector({ onRangeChange, loading }: DateRangeSelectorProps) {
  const [selectedRange, setSelectedRange] = useState<DateRangePreset>('30d');
  const [customStartDate, setCustomStartDate] = useState<string>('');
  const [customEndDate, setCustomEndDate] = useState<string>('');

  const handlePresetClick = (preset: DateRangePreset) => {
    setSelectedRange(preset);
    if (preset === 'custom') {
      // Don't trigger change until dates are selected
      return;
    }
    onRangeChange({ range: preset });
  };

  const handleCustomDateChange = () => {
    if (customStartDate && customEndDate) {
      onRangeChange({
        range: 'custom',
        startDate: customStartDate,
        endDate: customEndDate,
      });
    }
  };

  const presetButtons = [
    { key: '7d' as const, label: 'Son 7 Gün' },
    { key: '30d' as const, label: 'Son 30 Gün' },
    { key: '90d' as const, label: 'Son 3 Ay' },
    { key: 'all' as const, label: 'Tüm Zamanlar' },
    { key: 'custom' as const, label: 'Özel Aralık' },
  ];

  // Get today's date in YYYY-MM-DD format for max date
  const today = todayISO();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Tarih Aralığı</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Preset Buttons */}
          <div className="flex flex-wrap gap-2">
            {presetButtons.map((preset) => (
              <Button
                key={preset.key}
                onClick={() => handlePresetClick(preset.key)}
                disabled={loading}
                className={
                  selectedRange === preset.key
                    ? 'bg-primary text-white hover:bg-primary/90'
                    : 'bg-muted text-foreground/80 hover:bg-muted'
                }
              >
                {preset.label}
              </Button>
            ))}
          </div>

          {/* Custom Date Range Picker */}
          {selectedRange === 'custom' && (
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="start-date"
                    className="block text-sm font-medium text-foreground/80 mb-1"
                  >
                    Başlangıç Tarihi
                  </label>
                  <Input
                    id="start-date"
                    type="date"
                    value={customStartDate}
                    onChange={(e) => setCustomStartDate(e.target.value)}
                    max={customEndDate || today}
                  />
                </div>
                <div>
                  <label
                    htmlFor="end-date"
                    className="block text-sm font-medium text-foreground/80 mb-1"
                  >
                    Bitiş Tarihi
                  </label>
                  <Input
                    id="end-date"
                    type="date"
                    value={customEndDate}
                    onChange={(e) => setCustomEndDate(e.target.value)}
                    min={customStartDate}
                    max={today}
                  />
                </div>
              </div>
              <Button
                onClick={handleCustomDateChange}
                disabled={loading || !customStartDate || !customEndDate}
                className="w-full sm:w-auto"
              >
                Özel Aralığı Uygula
              </Button>
            </div>
          )}

          {loading && (
            <div className="text-sm text-muted-foreground text-center py-2">
              Veriler yükleniyor...
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

