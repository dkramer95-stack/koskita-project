import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { MapPin } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/i18n/LanguageContext';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { usePrefetchUnit } from '@/hooks/usePrefetchUnit';

export function RecentlyViewed() {
  const { ids } = useRecentlyViewed();
  const { t, formatCurrency } = useLanguage();
  const prefetch = usePrefetchUnit();

  const { data } = useQuery({
    queryKey: ['recent-units', ids.join(',')],
    queryFn: async () => {
      if (ids.length === 0) return [];
      const { data, error } = await supabase
        .from('units')
        .select('id, name, price_monthly, status, photos, buildings(name, address, photos)')
        .in('id', ids);
      if (error) throw error;
      // preserve recent order
      return ids
        .map((id) => data.find((u) => u.id === id))
        .filter(Boolean) as typeof data;
    },
    enabled: ids.length > 0,
  });

  if (!data || data.length === 0) return null;

  return (
    <section className="container px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl font-bold">{t('home.recently_viewed')}</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {data.map((unit) => {
          const building = unit.buildings as any;
          const photo =
            unit.photos?.[0] || building?.photos?.[0] || '/placeholder.svg';
          const isAvailable = unit.status === 'available';
          return (
            <Card
              key={unit.id}
              className="group min-w-[220px] shrink-0 overflow-hidden border-0 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <Link
                to={`/unit/${unit.id}`}
                aria-label={`View ${unit.name}`}
                onMouseEnter={() => prefetch(unit.id)}
                onFocus={() => prefetch(unit.id)}
                className="block focus:outline-none"
              >
                <div className="relative aspect-[4/3]">
                  <img src={photo} alt={unit.name} loading="lazy" className="h-full w-full object-cover" />
                  <Badge
                    variant={isAvailable ? 'default' : 'destructive'}
                    className="absolute left-2 top-2 text-[10px]"
                  >
                    {isAvailable ? t('listing.available') : t('listing.full')}
                  </Badge>
                </div>
                <CardContent className="space-y-0.5 p-3">
                  <p className="truncate text-sm font-bold">{unit.name}</p>
                  {building && (
                    <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {building.name}
                    </p>
                  )}
                  <p className="text-sm font-extrabold text-primary">
                    {formatCurrency(unit.price_monthly)}
                  </p>
                </CardContent>
              </Link>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
