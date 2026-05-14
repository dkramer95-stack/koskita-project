import { useLanguage } from '@/i18n/LanguageContext';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import type { Filters } from '@/pages/Search';

const ROOM_TYPES = ['Single', 'Double'];
const AMENITIES = ['WiFi', 'AC', 'Parking', 'Kamar Mandi Dalam', 'Dapur', 'Laundry', 'Security'];
const HUB_TYPES = ['MRT', 'KRL', 'BRT'] as const;

interface Props {
  filters: Filters;
  setFilters: React.Dispatch<React.SetStateAction<Filters>>;
  stations: { id: string; name: string; hub_type: string; line?: string | null }[];
  neighborhoods?: string[];
  onApply?: () => void;
}

export function SearchFilters({ filters, setFilters, stations = [], neighborhoods = [], onApply }: Props) {
  const { t, formatCurrency } = useLanguage();

  const filteredStations = stations.filter((s) =>
    filters.hubTypes.length === 0 ? true : filters.hubTypes.includes(s.hub_type)
  );

  return (
    <div className="space-y-5 py-2">
      {/* Price range */}
      <div>
        <Label className="mb-2 block text-sm font-bold">{t('filter.price_range')}</Label>
        <Slider
          min={0}
          max={10_000_000}
          step={500_000}
          value={[filters.priceMin, filters.priceMax]}
          onValueChange={([min, max]) => setFilters((f) => ({ ...f, priceMin: min, priceMax: max }))}
          className="mt-3"
        />
        <div className="mt-2 flex justify-between text-xs text-muted-foreground">
          <span>{formatCurrency(filters.priceMin)}</span>
          <span>{formatCurrency(filters.priceMax)}</span>
        </div>
      </div>

      <Separator />

      {/* Room type */}
      <div>
        <Label className="mb-2 block text-sm font-bold">{t('filter.room_type')}</Label>
        <div className="flex flex-wrap gap-2">
          {ROOM_TYPES.map((rt) => {
            const active = filters.roomTypes.includes(rt);
            return (
              <Button
                key={rt}
                variant={active ? 'default' : 'outline'}
                size="sm"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    roomTypes: active ? f.roomTypes.filter((r) => r !== rt) : [...f.roomTypes, rt],
                  }))
                }
              >
                {rt}
              </Button>
            );
          })}
        </div>
      </div>

      <Separator />

      {/* Amenities */}
      <div>
        <Label className="mb-2 block text-sm font-bold">{t('filter.amenities')}</Label>
        <div className="space-y-2">
          {AMENITIES.map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm">
              <Checkbox
                checked={filters.amenities.includes(a)}
                onCheckedChange={(checked) =>
                  setFilters((f) => ({
                    ...f,
                    amenities: checked
                      ? [...f.amenities, a]
                      : f.amenities.filter((am) => am !== a),
                  }))
                }
              />
              {a}
            </label>
          ))}
        </div>
      </div>

      <Separator />

      {/* Neighborhood */}
      {neighborhoods.length > 0 && (
        <>
          <div>
            <Label className="mb-2 block text-sm font-bold">{t('filter.neighborhood')}</Label>
            <div className="flex flex-wrap gap-2">
              {neighborhoods.map((n) => {
                const active = filters.neighborhoods.includes(n);
                return (
                  <Button
                    key={n}
                    variant={active ? 'default' : 'outline'}
                    size="sm"
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        neighborhoods: active
                          ? f.neighborhoods.filter((x) => x !== n)
                          : [...f.neighborhoods, n],
                      }))
                    }
                  >
                    {n}
                  </Button>
                );
              })}
            </div>
          </div>
          <Separator />
        </>
      )}

      {/* Transport type */}
      <div>
        <Label className="mb-2 block text-sm font-bold">{t('filter.transport_type')}</Label>
        <div className="flex flex-wrap gap-2">
          {HUB_TYPES.map((h) => {
            const active = filters.hubTypes.includes(h);
            return (
              <Button
                key={h}
                variant={active ? 'default' : 'outline'}
                size="sm"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    hubTypes: active ? f.hubTypes.filter((x) => x !== h) : [...f.hubTypes, h],
                    // Reset station if it no longer matches selected hub types
                    stationId:
                      f.stationId &&
                      !active &&
                      !stations.find((s) => s.id === f.stationId && [...f.hubTypes, h].includes(s.hub_type))
                        ? null
                        : f.stationId,
                  }))
                }
              >
                {h}
              </Button>
            );
          })}
        </div>

        {/* Maximum proximity */}
        <div className="mt-4 rounded-md border border-dashed p-3">
          <div className="flex items-center justify-between gap-2">
            <Label className="text-xs font-bold">{t('filter.max_proximity')}</Label>
            <span className="text-xs text-muted-foreground">
              {filters.maxProximityKm == null
                ? t('filter.any_distance')
                : `≤ ${filters.maxProximityKm} km`}
            </span>
          </div>
          {filters.hubTypes.length === 0 ? (
            <p className="mt-2 text-[11px] text-muted-foreground">
              {t('filter.max_proximity_hint')}
            </p>
          ) : (
            <>
              <Slider
                min={0.5}
                max={5}
                step={0.5}
                value={[filters.maxProximityKm ?? 2]}
                onValueChange={([v]) => setFilters((f) => ({ ...f, maxProximityKm: v }))}
                className="mt-3"
              />
              {filters.maxProximityKm != null && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="mt-2 h-6 px-2 text-[11px] text-muted-foreground"
                  onClick={() => setFilters((f) => ({ ...f, maxProximityKm: null }))}
                >
                  {t('filter.any_distance')}
                </Button>
              )}
            </>
          )}
        </div>
      </div>

      <Separator />

      {/* Train line */}
      <div>
        <Label className="mb-2 block text-sm font-bold">Jalur Kereta / Line</Label>
        <Select
          value={filters.line ?? 'none'}
          onValueChange={(v) => setFilters((f) => ({ ...f, line: v === 'none' ? null : v }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih jalur..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="none">Semua jalur</SelectItem>
            {Array.from(new Set(filteredStations.map((s) => s.line).filter(Boolean) as string[])).map((line) => (
              <SelectItem key={line} value={line}>{line}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      {/* Near station */}
      <div>
        <Label className="mb-2 block text-sm font-bold">{t('filter.near_station')}</Label>
        <Select
          value={filters.stationId ?? 'none'}
          onValueChange={(v) => setFilters((f) => ({ ...f, stationId: v === 'none' ? null : v }))}
        >
          <SelectTrigger>
            <SelectValue placeholder="Pilih stasiun..." />
          </SelectTrigger>
          <SelectContent className="max-h-60">
            <SelectItem value="none">Semua lokasi</SelectItem>
            {filteredStations.map((s) => (
              <SelectItem key={s.id} value={s.id}>
                <span className="flex items-center gap-1.5">
                  <span className="rounded bg-muted px-1 text-[10px] font-bold">{s.hub_type}</span>
                  {s.name}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {(filters.stationId || filters.line) && (
          <div className="mt-3">
            <Label className="text-xs text-muted-foreground">Radius: {filters.stationRadius} km</Label>
            <Slider
              min={0.5}
              max={5}
              step={0.5}
              value={[filters.stationRadius]}
              onValueChange={([v]) => setFilters((f) => ({ ...f, stationRadius: v }))}
              className="mt-2"
            />
          </div>
        )}
      </div>

      {/* Apply button (mobile only) */}
      {onApply && (
        <>
          <Separator />
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="flex-1"
              onClick={() => {
                setFilters({
                  query: '',
                  priceMin: 0,
                  priceMax: 10_000_000,
                  roomTypes: [],
                  amenities: [],
                  neighborhoods: [],
                  hubTypes: [],
                  stationId: null,
                  stationRadius: 2,
                  line: null,
                  maxProximityKm: null,
                });
              }}
            >
              {t('filter.reset')}
            </Button>
            <Button className="flex-1 font-bold" onClick={onApply}>
              {t('filter.apply')}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
