import { useState, useMemo } from 'react';
import { format, addDays } from 'date-fns';
import { CalendarIcon } from 'lucide-react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cn } from '@/lib/utils';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

interface ReservationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  unit: {
    id: string;
    name: string;
    price_monthly: number;
    deposit: number | null;
    utilities: number | null;
    building_id: string;
  };
  ownerId: string;
}

const DURATION_OPTIONS = [1, 3, 6, 12];

export function ReservationDialog({ open, onOpenChange, unit, ownerId }: ReservationDialogProps) {
  const { t, formatCurrency } = useLanguage();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [moveInDate, setMoveInDate] = useState<Date | undefined>();
  const [duration, setDuration] = useState('1');

  const durationNum = parseInt(duration, 10);

  const pricing = useMemo(() => {
    const rent = unit.price_monthly * durationNum;
    const deposit = unit.deposit ?? 0;
    const utilities = (unit.utilities ?? 0) * durationNum;
    return { rent, deposit, utilities, total: rent + deposit + utilities };
  }, [unit, durationNum]);

  const createBooking = useMutation({
    mutationFn: async () => {
      if (!user || !moveInDate) throw new Error('Missing data');
      // SECURITY: Use server-side RPC. The DB computes total_amount and looks up
      // the real owner_id — clients cannot tamper with price or owner.
      const { error } = await supabase.rpc('create_booking', {
        p_unit_id: unit.id,
        p_move_in_date: format(moveInDate, 'yyyy-MM-dd'),
        p_duration_months: durationNum,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(t('listing.reservation_success'));
      queryClient.invalidateQueries({ queryKey: ['unit', unit.id] });
      onOpenChange(false);
      setMoveInDate(undefined);
      setDuration('1');
    },
    onError: () => {
      toast.error('Failed to create reservation');
    },
  });

  const minDate = addDays(new Date(), 1);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-xl font-extrabold">
            {t('listing.reserve')}
          </DialogTitle>
          <p className="text-sm text-muted-foreground">{unit.name}</p>
        </DialogHeader>

        <div className="space-y-5 py-2">
          {/* Move-in date */}
          <div className="space-y-2">
            <label className="text-sm font-bold">{t('listing.move_in_date')}</label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    'w-full justify-start text-left font-normal',
                    !moveInDate && 'text-muted-foreground'
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {moveInDate ? format(moveInDate, 'PPP') : t('listing.pick_date')}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={moveInDate}
                  onSelect={setMoveInDate}
                  disabled={(date) => date < minDate}
                  initialFocus
                  className={cn('p-3 pointer-events-auto')}
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <label className="text-sm font-bold">{t('listing.duration')}</label>
            <Select value={duration} onValueChange={setDuration}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {DURATION_OPTIONS.map((m) => (
                  <SelectItem key={m} value={String(m)}>
                    {m} {t('listing.months')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Price summary */}
          <div className="rounded-xl bg-muted/50 p-4 space-y-2.5">
            <h4 className="text-sm font-bold">{t('listing.price_breakdown')}</h4>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">
                {t('listing.monthly_rent')} × {durationNum}
              </span>
              <span className="font-semibold">{formatCurrency(pricing.rent)}</span>
            </div>
            {pricing.deposit > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">{t('listing.deposit')}</span>
                <span className="font-semibold">{formatCurrency(pricing.deposit)}</span>
              </div>
            )}
            {pricing.utilities > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">
                  {t('listing.utilities')} × {durationNum}
                </span>
                <span className="font-semibold">{formatCurrency(pricing.utilities)}</span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between">
              <span className="font-bold">{t('listing.total_cost')}</span>
              <span className="text-lg font-extrabold text-primary">
                {formatCurrency(pricing.total)}
              </span>
            </div>
          </div>

          {/* Confirm */}
          <Button
            className="w-full text-base font-bold"
            size="lg"
            disabled={!moveInDate || createBooking.isPending}
            onClick={() => createBooking.mutate()}
          >
            {createBooking.isPending
              ? t('common.loading')
              : t('listing.confirm_reservation')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
