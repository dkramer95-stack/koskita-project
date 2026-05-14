import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { SearchFilters } from '@/components/search/SearchFilters';
import { SearchResultCard } from '@/components/search/SearchResultCard';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Search as SearchIcon, SlidersHorizontal, X } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export type Sort = 'price_asc' | 'price_desc' | 'newest' | 'distance';

export type Filters = {
  query: string;
  priceMin: number;
  priceMax: number;
  roomTypes: string[];
  amenities: string[];
  neighborhoods: string[];
  hubTypes: string[];
  stationId: string | null;
  stationRadius: number;
  line: string | null;
  maxProximityKm: number | null;
};

const PAGE_SIZE = 20;
const PRICE_MAX = 10_000_000;

const defaultFilters: Filters = {
  query: '',
  priceMin: 0,
  priceMax: PRICE_MAX,
  roomTypes: [],
  amenities: [],
  neighborhoods: [],
  hubTypes: [],
  stationId: null,
  stationRadius: 2,
  line: null,
  maxProximityKm: null,
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function filtersFromParams(sp: URLSearchParams): Filters {
  return {
    query: sp.get('q') ?? sp.get('area') ?? '',
    priceMin: Number(sp.get('min') ?? 0) || 0,
    priceMax: Number(sp.get('max') ?? PRICE_MAX) || PRICE_MAX,
    roomTypes: sp.get('rooms')?.split(',').filter(Boolean) ?? [],
    amenities: sp.get('amenities')?.split(',').filter(Boolean) ?? [],
    neighborhoods: sp.get('hoods')?.split(',').filter(Boolean) ?? [],
    hubTypes: sp.get('hubs')?.split(',').filter(Boolean) ?? [],
    stationId: sp.get('station'),
    stationRadius: Number(sp.get('radius') ?? 2) || 2,
    line: sp.get('line'),
    maxProximityKm: sp.get('prox') ? Number(sp.get('prox')) || null : null,
  };
}

function paramsFromFilters(f: Filters, sort: Sort, page: number): URLSearchParams {
  const sp = new URLSearchParams();
  if (f.query) sp.set('q', f.query);
  if (f.priceMin > 0) sp.set('min', String(f.priceMin));
  if (f.priceMax < PRICE_MAX) sp.set('max', String(f.priceMax));
  if (f.roomTypes.length) sp.set('rooms', f.roomTypes.join(','));
  if (f.amenities.length) sp.set('amenities', f.amenities.join(','));
  if (f.neighborhoods.length) sp.set('hoods', f.neighborhoods.join(','));
  if (f.hubTypes.length) sp.set('hubs', f.hubTypes.join(','));
  if (f.stationId) sp.set('station', f.stationId);
  if (f.line) sp.set('line', f.line);
  if (f.stationId || f.line) sp.set('radius', String(f.stationRadius));
  if (f.maxProximityKm != null) sp.set('prox', String(f.maxProximityKm));
  if (sort !== 'price_asc') sp.set('sort', sort);
  if (page > 1) sp.set('page', String(page));
  return sp;
}

export default function SearchPage() {
  const { t, formatCurrency } = useLanguage();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [filters, setFilters] = useState<Filters>(() => filtersFromParams(searchParams));
  const [sort, setSort] = useState<Sort>(() => (searchParams.get('sort') as Sort) || 'price_asc');
  const [page, setPage] = useState(() => Math.max(1, Number(searchParams.get('page') ?? 1) || 1));
  const [sheetOpen, setSheetOpen] = useState(false);

  // Sync state -> URL (debounced for query)
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams(paramsFromFilters(filters, sort, page), { replace: true });
    }, 200);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, sort, page]);

  // Reset to page 1 whenever filters/sort change
  useEffect(() => {
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    filters.query,
    filters.priceMin,
    filters.priceMax,
    filters.roomTypes.join(','),
    filters.amenities.join(','),
    filters.neighborhoods.join(','),
    filters.hubTypes.join(','),
    filters.stationId,
    filters.line,
    filters.stationRadius,
    sort,
  ]);

  // Disable distance sort when no transport filter is active
  const distanceSortAvailable =
    !!filters.stationId || !!filters.line || filters.hubTypes.length > 0;
  useEffect(() => {
    if (sort === 'distance' && !distanceSortAvailable) setSort('price_asc');
  }, [sort, distanceSortAvailable]);

  const { data: units, isLoading } = useQuery({
    queryKey: ['search-units'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units')
        .select('*, buildings!inner(id, name, address, neighborhood, latitude, longitude, photos)')
        .order('price_monthly');
      if (error) throw error;
      return data;
    },
  });

  const { data: stations } = useQuery({
    queryKey: ['stations'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('transportation_hubs')
        .select('*')
        .order('name');
      if (error) throw error;
      return data;
    },
  });

  const neighborhoods = useMemo(() => {
    const set = new Set<string>();
    units?.forEach((u: any) => {
      const n = u.buildings?.neighborhood;
      if (n) set.add(n);
    });
    return Array.from(set).sort();
  }, [units]);

  const selectedStation = stations?.find((s) => s.id === filters.stationId);
  const lineStations = useMemo(
    () => (filters.line ? stations?.filter((s: any) => s.line === filters.line) ?? [] : []),
    [stations, filters.line]
  );

  // Compute nearest-station distance per unit (used by distance sort + display)
  const distanceFor = useMemo(() => {
    return (b: any): number | null => {
      if (!b?.latitude || !b?.longitude) return null;
      let pool: any[] = [];
      if (selectedStation) pool = [selectedStation];
      else if (lineStations.length > 0) pool = lineStations;
      else if (stations) {
        pool = filters.hubTypes.length > 0
          ? stations.filter((s: any) => filters.hubTypes.includes(s.hub_type))
          : stations;
      }
      if (pool.length === 0) return null;
      let min = Infinity;
      for (const s of pool) {
        const d = haversineKm(s.latitude, s.longitude, b.latitude, b.longitude);
        if (d < min) min = d;
      }
      return Number.isFinite(min) ? min : null;
    };
  }, [selectedStation, lineStations, stations, filters.hubTypes]);

  const filtered = useMemo(() => {
    if (!units) return [];
    const arr = units.filter((u) => {
      const b = u.buildings as any;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        if (
          !u.name.toLowerCase().includes(q) &&
          !b.name.toLowerCase().includes(q) &&
          !b.address.toLowerCase().includes(q) &&
          !(b.neighborhood ?? '').toLowerCase().includes(q)
        )
          return false;
      }
      if (u.price_monthly < filters.priceMin || u.price_monthly > filters.priceMax) return false;
      if (filters.roomTypes.length > 0 && !filters.roomTypes.includes(u.room_type)) return false;
      if (
        filters.amenities.length > 0 &&
        !filters.amenities.every((a) => u.amenities?.includes(a))
      )
        return false;
      if (filters.neighborhoods.length > 0 && !filters.neighborhoods.includes(b.neighborhood))
        return false;
      if (filters.stationId && selectedStation && b.latitude && b.longitude) {
        const dist = haversineKm(selectedStation.latitude, selectedStation.longitude, b.latitude, b.longitude);
        if (dist > filters.stationRadius) return false;
      }
      if (filters.line && lineStations.length > 0 && b.latitude && b.longitude) {
        const near = lineStations.some(
          (s: any) => haversineKm(s.latitude, s.longitude, b.latitude, b.longitude) <= filters.stationRadius
        );
        if (!near) return false;
      }
      // Maximum proximity (only effective when transport-type filters are present)
      if (
        filters.maxProximityKm != null &&
        filters.hubTypes.length > 0 &&
        !filters.stationId &&
        !filters.line
      ) {
        const d = distanceFor(b);
        if (d == null || d > filters.maxProximityKm) return false;
      }
      return true;
    });

    if (sort === 'price_asc') arr.sort((a, b) => a.price_monthly - b.price_monthly);
    else if (sort === 'price_desc') arr.sort((a, b) => b.price_monthly - a.price_monthly);
    else if (sort === 'newest') arr.sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''));
    else if (sort === 'distance') {
      arr.sort((a, b) => {
        const da = distanceFor(a.buildings) ?? Infinity;
        const db = distanceFor(b.buildings) ?? Infinity;
        return da - db;
      });
    }
    return arr;
  }, [units, filters, selectedStation, lineStations, sort, distanceFor]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeFilterCount =
    (filters.roomTypes.length > 0 ? 1 : 0) +
    (filters.amenities.length > 0 ? 1 : 0) +
    (filters.neighborhoods.length > 0 ? 1 : 0) +
    (filters.hubTypes.length > 0 ? 1 : 0) +
    (filters.stationId ? 1 : 0) +
    (filters.line ? 1 : 0) +
    (filters.maxProximityKm != null ? 1 : 0) +
    (filters.priceMin > 0 || filters.priceMax < PRICE_MAX ? 1 : 0);

  return (
    <AppLayout>
      <div className="container space-y-4 px-4 py-4 pb-24">
        {/* Search bar + filter toggle */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('home.search.placeholder')}
              value={filters.query}
              onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
              className="pl-9"
            />
          </div>
          <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="relative shrink-0 md:hidden">
                <SlidersHorizontal className="h-4 w-4" />
                {activeFilterCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto rounded-t-2xl">
              <SheetHeader>
                <SheetTitle>Filter</SheetTitle>
              </SheetHeader>
              <SearchFilters
                filters={filters}
                setFilters={setFilters}
                stations={stations ?? []}
                neighborhoods={neighborhoods}
                onApply={() => setSheetOpen(false)}
              />
            </SheetContent>
          </Sheet>
        </div>

        {/* Active filter badges */}
        {activeFilterCount > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {filters.roomTypes.map((rt) => (
              <Badge key={rt} variant="secondary" className="gap-1 text-xs">
                {rt}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, roomTypes: f.roomTypes.filter((r) => r !== rt) }))}
                />
              </Badge>
            ))}
            {filters.amenities.map((a) => (
              <Badge key={a} variant="secondary" className="gap-1 text-xs">
                {a}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, amenities: f.amenities.filter((am) => am !== a) }))}
                />
              </Badge>
            ))}
            {filters.neighborhoods.map((n) => (
              <Badge key={n} variant="secondary" className="gap-1 text-xs">
                📍 {n}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, neighborhoods: f.neighborhoods.filter((x) => x !== n) }))}
                />
              </Badge>
            ))}
            {filters.hubTypes.map((h) => (
              <Badge key={h} variant="secondary" className="gap-1 text-xs">
                {h}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, hubTypes: f.hubTypes.filter((x) => x !== h) }))}
                />
              </Badge>
            ))}
            {selectedStation && (
              <Badge variant="secondary" className="gap-1 text-xs">
                ≤{filters.stationRadius}km {selectedStation.name}
                <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters((f) => ({ ...f, stationId: null }))} />
              </Badge>
            )}
            {filters.line && (
              <Badge variant="secondary" className="gap-1 text-xs">
                🚆 {filters.line} (≤{filters.stationRadius}km)
                <X className="h-3 w-3 cursor-pointer" onClick={() => setFilters((f) => ({ ...f, line: null }))} />
              </Badge>
            )}
            {filters.maxProximityKm != null && filters.hubTypes.length > 0 && !filters.stationId && !filters.line && (
              <Badge variant="secondary" className="gap-1 text-xs">
                ≤{filters.maxProximityKm}km {filters.hubTypes.join('/')}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, maxProximityKm: null }))}
                />
              </Badge>
            )}
            {(filters.priceMin > 0 || filters.priceMax < PRICE_MAX) && (
              <Badge variant="secondary" className="gap-1 text-xs">
                {formatCurrency(filters.priceMin)} – {formatCurrency(filters.priceMax)}
                <X
                  className="h-3 w-3 cursor-pointer"
                  onClick={() => setFilters((f) => ({ ...f, priceMin: 0, priceMax: PRICE_MAX }))}
                />
              </Badge>
            )}
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs text-muted-foreground"
              onClick={() => setFilters(defaultFilters)}
            >
              {t('filter.reset')}
            </Button>
          </div>
        )}

        <div className="grid gap-6 md:grid-cols-[260px_1fr]">
          <div className="hidden md:block">
            <div className="sticky top-20 space-y-4 rounded-xl border p-4">
              <h3 className="font-bold">Filter</h3>
              <SearchFilters
                filters={filters}
                setFilters={setFilters}
                stations={stations ?? []}
                neighborhoods={neighborhoods}
              />
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {isLoading ? '...' : `${filtered.length} ${t('filter.results')}`}
              </p>
              <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
                <SelectTrigger className="h-8 w-[200px] text-xs" aria-label={t('filter.sort.label')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="price_asc">{t('filter.sort.price_asc')}</SelectItem>
                  <SelectItem value="price_desc">{t('filter.sort.price_desc')}</SelectItem>
                  <SelectItem value="newest">{t('filter.sort.newest')}</SelectItem>
                  {distanceSortAvailable && (
                    <SelectItem value="distance">{t('filter.sort.distance')}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>

            {isLoading ? (
              <div className="grid gap-3 sm:grid-cols-2">
                {Array.from({ length: 6 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center py-16 text-center">
                <SearchIcon className="mb-3 h-10 w-10 text-muted-foreground/40" />
                <p className="font-semibold text-muted-foreground">Tidak ada hasil</p>
                <p className="mt-1 text-sm text-muted-foreground/70">Coba ubah filter pencarian</p>
                {activeFilterCount > 0 && (
                  <Button variant="outline" size="sm" className="mt-4" onClick={() => setFilters(defaultFilters)}>
                    {t('filter.reset')}
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="grid gap-3 sm:grid-cols-2">
                  {pageItems.map((unit) => (
                    <SearchResultCard
                      key={unit.id}
                      unit={unit}
                      building={unit.buildings as any}
                      formatCurrency={formatCurrency}
                      t={t}
                    />
                  ))}
                </div>

                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safePage === 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Sebelumnya
                    </Button>
                    <span className="text-xs text-muted-foreground">
                      Halaman {safePage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={safePage === totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Selanjutnya
                    </Button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
