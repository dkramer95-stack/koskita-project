import { Link, useNavigate } from 'react-router-dom';
import { Heart, MapPin } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useFavorites } from '@/hooks/useFavorites';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { FavoriteButton } from '@/components/unit/FavoriteButton';
import { usePrefetchUnit } from '@/hooks/usePrefetchUnit';

export default function Saved() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { data, isLoading } = useFavorites();
  const { formatCurrency, t } = useLanguage();
  const prefetch = usePrefetchUnit();

  if (!authLoading && !user) {
    return (
      <AppLayout>
        <div className="container px-4 py-16 text-center">
          <Heart className="mx-auto mb-4 h-12 w-12 text-muted-foreground/40" />
          <h1 className="text-xl font-bold">Login dulu untuk menyimpan kos</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Simpan kos favoritmu dan lihat kapan saja.
          </p>
          <Button className="mt-4" onClick={() => navigate('/login')}>
            {t('nav.login')}
          </Button>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <div className="container px-4 py-6">
        <h1 className="mb-4 text-2xl font-extrabold">Tersimpan</h1>

        {isLoading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <div className="flex flex-col items-center py-16 text-center">
            <Heart className="mb-3 h-12 w-12 text-muted-foreground/40" />
            <p className="font-semibold text-muted-foreground">Belum ada kos tersimpan</p>
            <p className="mt-1 text-sm text-muted-foreground/70">
              Tekan ikon hati pada kartu kos untuk menyimpannya.
            </p>
            <Button className="mt-4" onClick={() => navigate('/search')}>
              Jelajahi Kos
            </Button>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {data.map((row) => {
              const unit = row.units as any;
              const building = unit.buildings as any;
              const photo = unit.photos?.[0] || building?.photos?.[0] || '/placeholder.svg';
              const isAvailable = unit.status === 'available';
              return (
                <Card
                  key={unit.id}
                  className="group relative overflow-hidden border-0 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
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
                    <CardContent className="space-y-1 p-3">
                      <h3 className="truncate text-sm font-bold">{unit.name}</h3>
                      {building && (
                        <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                          <MapPin className="h-3 w-3 shrink-0" />
                          {building.name}
                        </p>
                      )}
                      <p className="text-sm font-extrabold text-primary">
                        {formatCurrency(unit.price_monthly)}
                        <span className="text-[10px] font-normal text-muted-foreground">
                          {t('listing.per_month')}
                        </span>
                      </p>
                    </CardContent>
                  </Link>
                  <FavoriteButton unitId={unit.id} className="absolute right-2 top-2" />
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </AppLayout>
  );
}
