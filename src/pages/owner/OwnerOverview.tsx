import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { OwnerLayout } from '@/components/layout/OwnerLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Building2, DoorOpen, CheckCircle2, Wrench, TrendingUp } from 'lucide-react';

export default function OwnerOverview() {
  const { user } = useAuth();
  const { t, formatCurrency } = useLanguage();

  const { data: buildings, isLoading: buildingsLoading } = useQuery({
    queryKey: ['owner-buildings', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buildings')
        .select('id, name')
        .eq('owner_id', user!.id);
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: units, isLoading: unitsLoading } = useQuery({
    queryKey: ['owner-units', user?.id],
    queryFn: async () => {
      if (!buildings || buildings.length === 0) return [];
      const buildingIds = buildings.map((b) => b.id);
      const { data, error } = await supabase
        .from('units')
        .select('id, status, price_monthly, building_id')
        .in('building_id', buildingIds);
      if (error) throw error;
      return data;
    },
    enabled: !!buildings && buildings.length > 0,
  });

  const isLoading = buildingsLoading || unitsLoading;
  const totalUnits = units?.length ?? 0;
  const available = units?.filter((u) => u.status === 'available').length ?? 0;
  const occupied = units?.filter((u) => u.status === 'occupied').length ?? 0;
  const maintenance = units?.filter((u) => u.status === 'maintenance').length ?? 0;
  const occupancyRate = totalUnits > 0 ? Math.round((occupied / totalUnits) * 100) : 0;
  const monthlyRevenue = units?.filter((u) => u.status === 'occupied').reduce((sum, u) => sum + u.price_monthly, 0) ?? 0;

  const stats = [
    { label: t('owner.my_properties'), value: buildings?.length ?? 0, icon: Building2, color: 'text-primary' },
    { label: t('owner.total_units'), value: totalUnits, icon: DoorOpen, color: 'text-foreground' },
    { label: t('owner.available_units'), value: available, icon: DoorOpen, color: 'text-primary' },
    { label: t('owner.occupied_units'), value: occupied, icon: CheckCircle2, color: 'text-accent' },
    { label: 'Maintenance', value: maintenance, icon: Wrench, color: 'text-muted-foreground' },
    { label: t('owner.occupancy'), value: `${occupancyRate}%`, icon: TrendingUp, color: 'text-primary' },
  ];

  return (
    <OwnerLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-extrabold">{t('owner.overview')}</h1>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {stats.map((s) => (
              <Card key={s.label} className="border-0 shadow-sm">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                    <s.icon className={`h-6 w-6 ${s.color}`} />
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold">{s.value}</p>
                    <p className="text-sm text-muted-foreground">{s.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Revenue card */}
        <Card className="border-0 shadow-sm">
          <CardContent className="p-5">
            <p className="text-sm font-semibold text-muted-foreground">{t('owner.revenue')} ({t('listing.per_month')})</p>
            <p className="mt-1 text-3xl font-extrabold text-primary">{formatCurrency(monthlyRevenue)}</p>
          </CardContent>
        </Card>
      </div>
    </OwnerLayout>
  );
}
