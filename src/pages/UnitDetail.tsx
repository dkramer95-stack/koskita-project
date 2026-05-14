import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { AppLayout } from '@/components/layout/AppLayout';
import { PhotoGallery } from '@/components/unit/PhotoGallery';
import { FloorPlanViewer } from '@/components/unit/FloorPlanViewer';
import { BuildingStats } from '@/components/unit/BuildingStats';
import { OwnerProfileCard } from '@/components/unit/OwnerProfileCard';
import { PriceBreakdown } from '@/components/unit/PriceBreakdown';
import { ReservationDialog } from '@/components/unit/ReservationDialog';
import { UnitConcierge } from '@/components/unit/UnitConcierge';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, MapPin, Ruler, Wifi, Car, ShowerHead, Wind, Utensils, Shirt, Shield, Star, Users } from 'lucide-react';
import { useWaitlist } from '@/hooks/useWaitlist';
import { useAuth } from '@/hooks/useAuth';
import { useEffect } from 'react';
import { useRecentlyViewed } from '@/hooks/useRecentlyViewed';
import { FavoriteButton } from '@/components/unit/FavoriteButton';


const amenityIcons: Record<string, typeof Wifi> = {
  WiFi: Wifi, Parking: Car, 'Kamar Mandi Dalam': ShowerHead, AC: Wind,
  Dapur: Utensils, Laundry: Shirt, Security: Shield,
};

export default function UnitDetail() {
  const { unitId } = useParams<{ unitId: string }>();
  const navigate = useNavigate();
  const { t, formatCurrency } = useLanguage();

  const { data: unit, isLoading: unitLoading } = useQuery({
    queryKey: ['unit', unitId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units')
        .select('*')
        .eq('id', unitId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!unitId,
  });

  const { data: building } = useQuery({
    queryKey: ['building', unit?.building_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buildings')
        .select('*')
        .eq('id', unit!.building_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!unit?.building_id,
  });

  const { data: ownerProfile } = useQuery({
    queryKey: ['owner-profile', building?.owner_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', building!.owner_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!building?.owner_id,
  });

  const { user } = useAuth();
  const [reserveOpen, setReserveOpen] = useState(false);
  const { isOnWaitlist, waitlistCount, joinWaitlist, leaveWaitlist } = useWaitlist(unit?.building_id, unit?.id);
  const { add: addRecent } = useRecentlyViewed();
  useEffect(() => {
    if (unit?.id) addRecent(unit.id);
  }, [unit?.id, addRecent]);

  const { data: allUnits } = useQuery({
    queryKey: ['building-units', unit?.building_id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units')
        .select('id, status')
        .eq('building_id', unit!.building_id);
      if (error) throw error;
      return data;
    },
    enabled: !!unit?.building_id,
  });

  if (unitLoading) {
    return (
      <AppLayout>
        <div className="container space-y-4 px-4 py-6">
          <Skeleton className="aspect-[16/10] w-full rounded-xl" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <div className="grid gap-4 md:grid-cols-2">
            <Skeleton className="h-40" />
            <Skeleton className="h-40" />
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!unit) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-20">
          <p className="text-lg font-semibold text-muted-foreground">Unit not found</p>
          <Button variant="ghost" onClick={() => navigate(-1)} className="mt-4">
            {t('common.back')}
          </Button>
        </div>
      </AppLayout>
    );
  }

  const totalUnits = allUnits?.length ?? 0;
  const availableUnits = allUnits?.filter((u) => u.status === 'available').length ?? 0;
  const occupiedUnits = allUnits?.filter((u) => u.status === 'occupied').length ?? 0;
  const maintenanceUnits = allUnits?.filter((u) => u.status === 'maintenance').length ?? 0;
  const isAvailable = unit.status === 'available';

  const allPhotos = [
    ...(unit.photos ?? []),
    ...(building?.photos ?? []),
  ];

  return (
    <AppLayout>
      {/* Back button overlay on mobile */}
      <div className="sticky top-16 z-30 bg-background/80 backdrop-blur-sm md:hidden">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 px-4 py-2 text-sm font-medium text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          {t('common.back')}
        </button>
      </div>

      <PhotoGallery photos={allPhotos} name={unit.name} />

      <div className="container px-4 py-6">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
          {/* Left column */}
          <div className="space-y-5">
            {/* Title & location */}
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <Badge
                  variant={isAvailable ? 'default' : 'destructive'}
                  className="text-xs font-semibold"
                >
                  {isAvailable ? t('listing.available') : t('listing.full')}
                </Badge>
                <Badge variant="secondary" className="text-xs">
                  {unit.room_type}
                </Badge>
                {unit.size_sqm && (
                  <Badge variant="secondary" className="gap-1 text-xs">
                    <Ruler className="h-3 w-3" />
                    {unit.size_sqm} m²
                  </Badge>
                )}
              </div>

              <div className="flex items-start justify-between gap-2">
                <h1 className="text-2xl font-extrabold leading-tight md:text-3xl">
                  {unit.name}
                </h1>
                <FavoriteButton unitId={unit.id} />
              </div>
              {building && (
                <>
                  <p className="mt-1 text-base font-semibold text-primary">
                    {building.name}
                  </p>
                  <div className="mt-1 flex items-center gap-1 text-sm text-muted-foreground">
                    <MapPin className="h-4 w-4 shrink-0" />
                    {building.address}
                  </div>
                </>
              )}

              <div className="mt-3">
                <span className="text-2xl font-extrabold text-primary">
                  {formatCurrency(unit.price_monthly)}
                </span>
                <span className="text-sm text-muted-foreground">{t('listing.per_month')}</span>
              </div>
            </div>

            {/* Amenities */}
            {unit.amenities && unit.amenities.length > 0 && (
              <div>
                <h3 className="mb-3 text-sm font-bold">{t('listing.facilities')}</h3>
                <div className="flex flex-wrap gap-2">
                  {unit.amenities.map((a) => {
                    const Icon = amenityIcons[a] || Star;
                    return (
                      <div
                        key={a}
                        className="flex items-center gap-1.5 rounded-lg bg-muted/60 px-3 py-2 text-sm"
                      >
                        <Icon className="h-4 w-4 text-primary" />
                        <span>{a}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Description */}
            {building?.description && (
              <div>
                <h3 className="mb-2 text-sm font-bold">Deskripsi</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {building.description}
                </p>
              </div>
            )}

            {/* Floor plan */}
            <FloorPlanViewer url={building?.floor_plan_url ?? null} />

            {/* Building stats */}
            <BuildingStats
              totalUnits={totalUnits}
              availableUnits={availableUnits}
              occupiedUnits={occupiedUnits}
              maintenanceUnits={maintenanceUnits}
            />
          </div>

          {/* Right column - sticky sidebar */}
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            {/* Owner */}
            <OwnerProfileCard
              name={ownerProfile?.full_name ?? null}
              phone={ownerProfile?.phone ?? null}
              avatarUrl={ownerProfile?.avatar_url ?? null}
            />

            {/* Price breakdown */}
            <PriceBreakdown
              priceMonthly={unit.price_monthly}
              deposit={unit.deposit}
              utilities={unit.utilities}
            />

            {/* CTA buttons */}
            <div className="space-y-2">
              {isAvailable ? (
                user ? (
                  <Button
                    className="w-full text-base font-bold"
                    size="lg"
                    onClick={() => setReserveOpen(true)}
                  >
                    {t('listing.reserve')}
                  </Button>
                ) : (
                  <Button
                    className="w-full text-base font-bold"
                    size="lg"
                    onClick={() => navigate('/login')}
                  >
                    {t('listing.reserve')}
                  </Button>
                )
              ) : user ? (
                isOnWaitlist ? (
                  <Button
                    className="w-full text-base font-bold"
                    size="lg"
                    variant="outline"
                    onClick={() => leaveWaitlist.mutate()}
                    disabled={leaveWaitlist.isPending}
                  >
                    Keluar dari Waiting List
                  </Button>
                ) : (
                  <Button
                    className="w-full text-base font-bold"
                    size="lg"
                    onClick={() => joinWaitlist.mutate()}
                    disabled={joinWaitlist.isPending}
                  >
                    {t('listing.waitlist')}
                  </Button>
                )
              ) : (
                <Button
                  className="w-full text-base font-bold"
                  size="lg"
                  onClick={() => navigate('/login')}
                >
                  {t('listing.waitlist')}
                </Button>
              )}
              {waitlistCount > 0 && !isAvailable && (
                <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
                  <Users className="h-3.5 w-3.5" />
                  {waitlistCount} orang menunggu
                </p>
              )}
            </div>

            <UnitConcierge unitId={unit.id} unitName={unit.name} />
          </div>
        </div>
      </div>

      {unit && building && (
        <ReservationDialog
          open={reserveOpen}
          onOpenChange={setReserveOpen}
          unit={unit}
          ownerId={building.owner_id}
        />
      )}
    </AppLayout>
  );
}
