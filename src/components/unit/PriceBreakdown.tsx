import { useLanguage } from '@/i18n/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

interface PriceBreakdownProps {
  priceMonthly: number;
  deposit: number | null;
  utilities: number | null;
}

export function PriceBreakdown({ priceMonthly, deposit, utilities }: PriceBreakdownProps) {
  const { t, formatCurrency } = useLanguage();
  const total = priceMonthly + (deposit || 0) + (utilities || 0);

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <h3 className="mb-3 text-sm font-bold">{t('listing.price_breakdown')}</h3>
        <div className="space-y-2.5">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">{t('listing.monthly_rent')}</span>
            <span className="font-semibold">{formatCurrency(priceMonthly)}</span>
          </div>
          {(deposit ?? 0) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('listing.deposit')}</span>
              <span className="font-semibold">{formatCurrency(deposit!)}</span>
            </div>
          )}
          {(utilities ?? 0) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">{t('listing.utilities')}</span>
              <span className="font-semibold">{formatCurrency(utilities!)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between">
            <span className="font-bold">Total</span>
            <span className="text-lg font-extrabold text-primary">{formatCurrency(total)}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
