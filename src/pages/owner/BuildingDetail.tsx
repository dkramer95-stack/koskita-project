import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { OwnerLayout } from '@/components/layout/OwnerLayout';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Plus, Pencil, Trash2, MapPin, Users } from 'lucide-react';
import { toast } from 'sonner';

const statusColors: Record<string, string> = {
  available: 'bg-primary text-primary-foreground',
  occupied: 'bg-accent text-accent-foreground',
  maintenance: 'bg-muted text-muted-foreground',
};

export default function BuildingDetail() {
  const { buildingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t, formatCurrency } = useLanguage();
  const queryClient = useQueryClient();

  const { data: building, isLoading: buildingLoading } = useQuery({
    queryKey: ['building', buildingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('buildings')
        .select('*')
        .eq('id', buildingId!)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!buildingId,
  });

  const { data: units, isLoading: unitsLoading } = useQuery({
    queryKey: ['building-units', buildingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units')
        .select('*')
        .eq('building_id', buildingId!)
        .order('name');
      if (error) throw error;
      return data;
    },
    enabled: !!buildingId,
  });

  const { data: waitlistEntries } = useQuery({
    queryKey: ['waitlist-entries', buildingId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('waitlist')
        .select('id, tenant_id, created_at')
        .eq('building_id', buildingId!)
        .order('created_at');
      if (error) throw error;
      return data;
    },
    enabled: !!buildingId,
  });

  const statusMutation = useMutation({
    mutationFn: async ({ unitId, status }: { unitId: string; status: string }) => {
      const { error } = await supabase
        .from('units')
        .update({ status: status as 'available' | 'occupied' | 'maintenance' })
        .eq('id', unitId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-units', buildingId] });
      toast.success(t('owner.saved'));
    },
  });

  const deleteUnit = useMutation({
    mutationFn: async (unitId: string) => {
      const { error } = await supabase.from('units').delete().eq('id', unitId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-units', buildingId] });
      toast.success(t('owner.deleted'));
    },
  });

  if (buildingLoading) {
    return (
      <OwnerLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </OwnerLayout>
    );
  }

  if (!building) {
    return (
      <OwnerLayout>
        <p className="text-muted-foreground">Property not found</p>
      </OwnerLayout>
    );
  }

  const total = units?.length ?? 0;
  const available = units?.filter((u) => u.status === 'available').length ?? 0;
  const occupied = units?.filter((u) => u.status === 'occupied').length ?? 0;

  return (
    <OwnerLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate('/owner/buildings')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-extrabold">{building.name}</h1>
              <div className="flex items-center gap-1 text-sm text-muted-foreground">
                <MapPin className="h-3.5 w-3.5" />
                {building.address}
              </div>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate(`/owner/buildings/${buildingId}/edit`)} className="gap-2">
            <Pencil className="h-4 w-4" />
            {t('common.edit')}
          </Button>
        </div>

        {/* Stats row */}
        <div className="grid grid-cols-3 gap-3">
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-extrabold">{total}</p>
              <p className="text-xs text-muted-foreground">{t('owner.total_units')}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-extrabold text-primary">{available}</p>
              <p className="text-xs text-muted-foreground">{t('owner.available_units')}</p>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4 text-center">
              <p className="text-2xl font-extrabold text-accent">{occupied}</p>
              <p className="text-xs text-muted-foreground">{t('owner.occupied_units')}</p>
            </CardContent>
          </Card>
        </div>

        {/* Waitlist */}
        {(waitlistEntries?.length ?? 0) > 0 && (
          <Card className="border-0 shadow-sm">
            <CardContent className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-4 w-4 text-primary" />
                <h3 className="font-bold">{t('owner.waitlist')}</h3>
                <Badge variant="secondary" className="text-xs">{waitlistEntries!.length}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">
                {waitlistEntries!.length} tenant sedang menunggu unit tersedia di properti ini.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Units */}
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{t('owner.units')}</h2>
          <Button onClick={() => navigate(`/owner/buildings/${buildingId}/units/new`)} className="gap-2">
            <Plus className="h-4 w-4" />
            {t('owner.add_unit')}
          </Button>
        </div>

        {unitsLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
        ) : !units || units.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center py-10">
              <p className="text-muted-foreground">{t('owner.no_units')}</p>
              <Button onClick={() => navigate(`/owner/buildings/${buildingId}/units/new`)} className="mt-4 gap-2">
                <Plus className="h-4 w-4" />
                {t('owner.add_unit')}
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {units.map((unit) => (
              <Card key={unit.id} className="border-0 shadow-sm">
                <CardContent className="flex items-center justify-between gap-4 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-bold">{unit.name}</h3>
                      <Badge variant="secondary" className="text-xs">{unit.room_type}</Badge>
                      {unit.size_sqm && <span className="text-xs text-muted-foreground">{unit.size_sqm} m²</span>}
                    </div>
                    <p className="text-sm font-semibold text-primary">{formatCurrency(unit.price_monthly)}<span className="text-xs font-normal text-muted-foreground">{t('listing.per_month')}</span></p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select
                      value={unit.status}
                      onValueChange={(val) => statusMutation.mutate({ unitId: unit.id, status: val })}
                    >
                      <SelectTrigger className="w-[130px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="available">{t('listing.available')}</SelectItem>
                        <SelectItem value="occupied">Occupied</SelectItem>
                        <SelectItem value="maintenance">Maintenance</SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => navigate(`/owner/buildings/${buildingId}/units/${unit.id}`)}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        if (confirm('Delete this unit?')) deleteUnit.mutate(unit.id);
                      }}
                    >
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </OwnerLayout>
  );
}
