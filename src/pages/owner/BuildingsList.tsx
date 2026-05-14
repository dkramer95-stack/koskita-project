import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { OwnerLayout } from '@/components/layout/OwnerLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Plus, MapPin, Building2, ChevronRight } from 'lucide-react';

export default function BuildingsList() {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();

  const { data: buildings, isLoading } = useQuery({
    queryKey: ['owner-buildings', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buildings')
        .select('*')
        .eq('owner_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const { data: unitCounts } = useQuery({
    queryKey: ['owner-unit-counts', user?.id],
    queryFn: async () => {
      if (!buildings || buildings.length === 0) return {};
      const buildingIds = buildings.map((b) => b.id);
      const { data, error } = await supabase
        .from('units')
        .select('building_id, status')
        .in('building_id', buildingIds);
      if (error) throw error;
      const counts: Record<string, { total: number; available: number; occupied: number }> = {};
      data.forEach((u) => {
        if (!counts[u.building_id]) counts[u.building_id] = { total: 0, available: 0, occupied: 0 };
        counts[u.building_id].total++;
        if (u.status === 'available') counts[u.building_id].available++;
        if (u.status === 'occupied') counts[u.building_id].occupied++;
      });
      return counts;
    },
    enabled: !!buildings && buildings.length > 0,
  });

  return (
    <OwnerLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-extrabold">{t('owner.my_properties')}</h1>
          <Button onClick={() => navigate('/owner/buildings/new')} className="gap-2">
            <Plus className="h-4 w-4" />
            {t('owner.add_building')}
          </Button>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
          </div>
        ) : !buildings || buildings.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Building2 className="h-12 w-12 text-muted-foreground/50" />
              <p className="mt-4 text-muted-foreground">{t('owner.no_buildings')}</p>
              <Button onClick={() => navigate('/owner/buildings/new')} className="mt-4 gap-2">
                <Plus className="h-4 w-4" />
                {t('owner.add_building')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {buildings.map((b) => {
              const counts = unitCounts?.[b.id];
              const image = b.photos && b.photos.length > 0 ? b.photos[0] : null;
              return (
                <Card
                  key={b.id}
                  className="cursor-pointer overflow-hidden border-0 shadow-sm transition-all hover:shadow-md"
                  onClick={() => navigate(`/owner/buildings/${b.id}`)}
                >
                  <CardContent className="flex gap-4 p-0">
                    {image && (
                      <img src={image} alt={b.name} className="h-32 w-32 shrink-0 object-cover" />
                    )}
                    <div className="flex flex-1 items-center justify-between p-4">
                      <div className="space-y-1">
                        <h3 className="text-lg font-bold">{b.name}</h3>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="h-3.5 w-3.5" />
                          {b.address}
                        </div>
                        {counts && (
                          <div className="flex gap-2 pt-1">
                            <Badge variant="secondary" className="text-xs">{counts.total} unit</Badge>
                            <Badge className="text-xs">{counts.available} {t('listing.available').toLowerCase()}</Badge>
                            <Badge variant="outline" className="text-xs">{counts.occupied} occupied</Badge>
                          </div>
                        )}
                      </div>
                      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
