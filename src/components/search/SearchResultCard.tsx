import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Ruler } from 'lucide-react';
import { FavoriteButton } from '@/components/unit/FavoriteButton';
import { usePrefetchUnit } from '@/hooks/usePrefetchUnit';

interface Props {
  unit: {
    id: string;
    name: string;
    room_type: string;
    price_monthly: number;
    size_sqm: number | null;
    status: string;
    photos: string[] | null;
    amenities: string[] | null;
  };
  building: {
    name: string;
    address: string;
    photos: string[] | null;
  };
  formatCurrency: (n: number) => string;
  t: (key: any) => string;
}

export function SearchResultCard({ unit, building, formatCurrency, t }: Props) {
  const photo = unit.photos?.[0] || building.photos?.[0] || '/placeholder.svg';
  const isAvailable = unit.status === 'available';
  const prefetch = usePrefetchUnit();

  return (
    <Card className="group relative overflow-hidden border-0 shadow-sm transition-shadow hover:shadow-md">
      <Link
        to={`/unit/${unit.id}`}
        aria-label={`View ${unit.name}`}
        onMouseEnter={() => prefetch(unit.id)}
        onFocus={() => prefetch(unit.id)}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-xl"
      >
        <div className="relative aspect-[16/10]">
          <img
            src={photo}
            alt={unit.name}
            className="h-full w-full object-cover"
            loading="lazy"
          />
          <Badge
            variant={isAvailable ? 'default' : 'destructive'}
            className="absolute left-2 top-2 text-[10px]"
          >
            {isAvailable ? t('listing.available') : t('listing.full')}
          </Badge>
        </div>
        <CardContent className="p-3 space-y-1">
          <div className="flex items-center gap-1.5">
            <h3 className="font-bold text-sm truncate">{unit.name}</h3>
            <Badge variant="secondary" className="text-[10px] shrink-0">{unit.room_type}</Badge>
            {unit.size_sqm && (
              <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground shrink-0">
                <Ruler className="h-3 w-3" />
                {unit.size_sqm}m²
              </span>
            )}
          </div>
          <p className="text-xs text-muted-foreground truncate flex items-center gap-1">
            <MapPin className="h-3 w-3 shrink-0" />
            {building.name} · {building.address}
          </p>
          <p className="font-extrabold text-primary text-sm">
            {formatCurrency(unit.price_monthly)}
            <span className="text-[10px] font-normal text-muted-foreground">{t('listing.per_month')}</span>
          </p>
          {unit.amenities && unit.amenities.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {unit.amenities.slice(0, 3).map((a) => (
                <span key={a} className="rounded bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">
                  {a}
                </span>
              ))}
              {unit.amenities.length > 3 && (
                <span className="text-[10px] text-muted-foreground">+{unit.amenities.length - 3}</span>
              )}
            </div>
          )}
        </CardContent>
      </Link>
      <FavoriteButton unitId={unit.id} className="absolute right-2 top-2" size="sm" />
    </Card>
  );
}
