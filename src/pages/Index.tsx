import { MapPin, Train, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useLanguage } from '@/i18n/LanguageContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { RecentlyViewed } from '@/components/home/RecentlyViewed';
import { FavoriteButton } from '@/components/unit/FavoriteButton';
import { usePrefetchUnit } from '@/hooks/usePrefetchUnit';
import { SEO } from '@/components/SEO';

const PLACEHOLDER_IMAGE = '/placeholder.svg';

const neighborhoods = [
  { name: 'Kost Manggarai', area: 'Manggarai', emoji: '🏙️' },
  { name: 'Kost Sudirman', area: 'Sudirman', emoji: '🏢' },
  { name: 'Kost UI Depok', area: 'Depok', emoji: '🎓' },
  { name: 'Kost Kelapa Gading', area: 'Kelapa Gading', emoji: '🌴' },
  { name: 'Kost Tebet', area: 'Tebet', emoji: '☕' },
  { name: 'Kost Kemang', area: 'Kemang', emoji: '🍃' },
];

function ErrorState({ onRetry, t }: { onRetry: () => void; t: (key: any) => string }) {
  return (
    <div className="flex items-center justify-between rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
      <span className="text-destructive">{t('common.error_loading')}</span>
      <Button size="sm" variant="outline" onClick={onRetry}>{t('common.retry')}</Button>
    </div>
  );
}

function handleCardKeyDown(e: React.KeyboardEvent, action: () => void) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    action();
  }
}

export default function Index() {
  const { t, formatCurrency } = useLanguage();
  const navigate = useNavigate();
  const prefetchUnit = usePrefetchUnit();

  const {
    data: listings,
    isLoading,
    error: listingsError,
    refetch: refetchListings,
  } = useQuery({
    queryKey: ['featured-listings'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units')
        .select('id, name, price_monthly, status, photos, building_id, buildings(name, address, photos)')
        .limit(6);
      if (error) throw error;
      return data;
    },
  });

  const {
    data: areaCounts,
    isLoading: isLoadingAreaCounts,
    error: areaCountsError,
    refetch: refetchAreaCounts,
  } = useQuery({
    queryKey: ['area-counts'],
    queryFn: async (): Promise<Record<string, number>> => {
      const { data, error } = await supabase.rpc('get_area_counts');
      if (error) throw error;
      const map: Record<string, number> = {};
      for (const row of data ?? []) {
        if (row.area) map[row.area] = Number(row.count);
      }
      return map;
    },
  });

  const {
    data: stations,
    isLoading: isLoadingStations,
    error: stationsError,
    refetch: refetchStations,
  } = useQuery({
    queryKey: ['home-stations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transportation_hubs')
        .select('id, name, hub_type, line')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const lines = Array.from(new Set((stations ?? []).map((s) => s.line).filter(Boolean) as string[]));

  return (
    <AppLayout>
      <SEO
        title="KosKita — Sewa Kos di Jakarta"
        description="Temukan kos impianmu di Jakarta. Ribuan pilihan kos dengan filter lokasi, harga, fasilitas, dan dekat MRT/KRL."
        canonical={`${import.meta.env.VITE_SITE_URL ?? 'https://koskita.com'}/`}
      />
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-primary via-primary to-primary/80 px-4 pb-12 pt-10">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,hsl(var(--accent)/0.3),transparent_60%)]" />
        <div className="container relative">
          <h1 className="mb-3 max-w-md text-3xl font-extrabold leading-tight text-primary-foreground md:text-4xl">
            {t('home.hero.title')}
          </h1>
          <p className="max-w-sm text-sm text-primary-foreground/80">
            {t('home.hero.subtitle')}
          </p>
        </div>
      </section>

      <RecentlyViewed />

      {/* Neighborhoods */}
      <section className="container px-4 py-8">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('home.neighborhoods')}</h2>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => navigate('/search')}>
            {t('common.view_all')} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        {areaCountsError ? (
          <ErrorState onRetry={() => refetchAreaCounts()} t={t} />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {neighborhoods.map((n) => {
              const count = areaCounts?.[n.area] ?? 0;
              const go = () => navigate(`/search?area=${encodeURIComponent(n.area)}`);
              return (
                <Card
                  key={n.area}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${n.area} listings`}
                  onClick={go}
                  onKeyDown={(e) => handleCardKeyDown(e, go)}
                  className="cursor-pointer border-0 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <CardContent className="p-4 text-center">
                    <span className="text-3xl">{n.emoji}</span>
                    <p className="mt-2 text-sm font-semibold">{n.area}</p>
                    {isLoadingAreaCounts ? (
                      <Skeleton className="mx-auto mt-1 h-3 w-12" />
                    ) : (
                      <p className="text-xs text-muted-foreground">{count} kos</p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      {/* Near Transport */}
      <section className="container px-4 py-4">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('home.near_transport')}</h2>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => navigate('/search')}>
            {t('common.view_all')} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>

        {stationsError ? (
          <ErrorState onRetry={() => refetchStations()} t={t} />
        ) : (
          <>
            {/* Train line shortcuts */}
            {lines.length > 0 && (
              <div className="mb-3 flex flex-wrap gap-2">
                {lines.map((line) => (
                  <Button
                    key={line}
                    size="sm"
                    variant="outline"
                    className="rounded-full border-primary/30 text-xs"
                    onClick={() => navigate(`/search?line=${encodeURIComponent(line)}`)}
                  >
                    🚆 {line}
                  </Button>
                ))}
              </div>
            )}

            <div className="flex gap-3 overflow-x-auto pb-2">
              {isLoadingStations ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-[72px] min-w-[220px] shrink-0 rounded-lg" />
                ))
              ) : stations && stations.length === 0 ? (
                <p className="w-full py-8 text-center text-sm text-muted-foreground">{t('home.no_stations')}</p>
              ) : (
                (stations ?? []).slice(0, 8).map((s) => {
                  const go = () => navigate(`/search?station=${encodeURIComponent(s.id)}`);
                  return (
                    <Card
                      key={s.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`View listings near ${s.name}`}
                      onClick={go}
                      onKeyDown={(e) => handleCardKeyDown(e, go)}
                      className="min-w-[220px] shrink-0 cursor-pointer border-0 bg-card shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <CardContent className="flex items-center gap-3 p-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                          <Train className="h-5 w-5 text-primary" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold leading-tight">{s.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {s.hub_type}{s.line ? ` · ${s.line}` : ''}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </>
        )}
      </section>

      {/* Featured */}
      <section className="container px-4 py-6 pb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('home.featured')}</h2>
          <Button variant="ghost" size="sm" className="gap-1 text-primary" onClick={() => navigate('/search')}>
            {t('common.view_all')} <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
        {listingsError ? (
          <ErrorState onRetry={() => refetchListings()} t={t} />
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {isLoading && Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
            ))}
            {!isLoading && listings && listings.length === 0 && (
              <p className="col-span-full py-8 text-center text-sm text-muted-foreground">{t('home.no_listings')}</p>
            )}
            {listings?.map((unit) => {
              const building = unit.buildings;
              const image = (unit.photos && unit.photos.length > 0)
                ? unit.photos[0]
                : (building?.photos && building.photos.length > 0)
                  ? building.photos[0]
                  : PLACEHOLDER_IMAGE;
              const isAvailable = unit.status === 'available';

              return (
                <Card
                  key={unit.id}
                  className="group relative overflow-hidden border-0 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg focus-within:ring-2 focus-within:ring-ring motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <Link
                    to={`/unit/${unit.id}`}
                    aria-label={`View ${unit.name} details`}
                    onMouseEnter={() => prefetchUnit(unit.id)}
                    onFocus={() => prefetchUnit(unit.id)}
                    className="block focus:outline-none"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      <img
                        src={image}
                        alt={unit.name}
                        width={400}
                        height={300}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
                        loading="lazy"
                      />
                      {isAvailable ? (
                        <div className="absolute left-2 top-2 rounded-lg bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
                          {t('listing.available')}
                        </div>
                      ) : (
                        <div className="absolute left-2 top-2 rounded-lg bg-destructive px-2 py-1 text-xs font-semibold text-destructive-foreground">
                          {unit.status === 'occupied' ? t('listing.full') : t('listing.maintenance')}
                        </div>
                      )}
                    </div>
                    <CardContent className="p-4">
                      <h3 className="font-bold leading-tight">{unit.name}</h3>
                      {building && (
                        <>
                          <p className="mt-0.5 text-xs font-medium text-primary">{building.name}</p>
                          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3.5 w-3.5" />
                            {building.address}
                          </div>
                        </>
                      )}
                      <div className="mt-3 flex items-end justify-between">
                        <div>
                          <span className="text-lg font-extrabold text-primary">
                            {formatCurrency(unit.price_monthly)}
                          </span>
                          <span className="text-xs text-muted-foreground">{t('listing.per_month')}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Link>
                  <FavoriteButton unitId={unit.id} className="absolute right-2 top-2" size="sm" />
                  <div className="flex justify-end px-4 pb-4">
                    <Button
                      size="sm"
                      variant={isAvailable ? 'default' : 'outline'}
                      className="text-xs"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/unit/${unit.id}${isAvailable ? '?action=reserve' : '?action=waitlist'}`);
                      }}
                    >
                      {isAvailable ? t('listing.reserve') : t('listing.waitlist')}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>
    </AppLayout>
  );
}
