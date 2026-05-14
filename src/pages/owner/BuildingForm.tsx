import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { OwnerLayout } from '@/components/layout/OwnerLayout';
import { PhotoUploader } from '@/components/owner/PhotoUploader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

export default function BuildingForm() {
  const { buildingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isEdit = buildingId && buildingId !== 'new';

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [description, setDescription] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [floorPlanUrl, setFloorPlanUrl] = useState('');

  const { data: building, isLoading } = useQuery({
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
    enabled: !!isEdit,
  });

  useEffect(() => {
    if (building) {
      setName(building.name);
      setAddress(building.address);
      setDescription(building.description ?? '');
      setPhotos(building.photos ?? []);
      setFloorPlanUrl(building.floor_plan_url ?? '');
    }
  }, [building]);

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        name: name.trim(),
        address: address.trim(),
        description: description.trim() || null,
        photos,
        floor_plan_url: floorPlanUrl.trim() || null,
        owner_id: user!.id,
      };

      if (isEdit) {
        const { error } = await supabase
          .from('buildings')
          .update(payload)
          .eq('id', buildingId!);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('buildings').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['owner-buildings'] });
      toast.success(t('owner.saved'));
      navigate('/owner/buildings');
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isEdit && isLoading) {
    return (
      <OwnerLayout>
        <div className="space-y-4">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </OwnerLayout>
    );
  }

  return (
    <OwnerLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate('/owner/buildings')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-extrabold">
            {isEdit ? t('owner.edit_building') : t('owner.add_building')}
          </h1>
        </div>

        <Card className="border-0 shadow-sm">
          <CardContent className="space-y-5 p-6">
            <div className="space-y-2">
              <Label>{t('owner.building_name')}</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kos Harmoni Residence" />
            </div>

            <div className="space-y-2">
              <Label>{t('owner.building_address')}</Label>
              <Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Jl. Gajah Mada No. 12, Jakarta" />
            </div>

            <div className="space-y-2">
              <Label>{t('owner.building_description')}</Label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} />
            </div>

            <div className="space-y-2">
              <Label>{t('owner.photos')}</Label>
              <PhotoUploader photos={photos} onPhotosChange={setPhotos} folder="buildings" />
            </div>

            <div className="space-y-2">
              <Label>{t('listing.floor_plan')} (URL)</Label>
              <Input value={floorPlanUrl} onChange={(e) => setFloorPlanUrl(e.target.value)} placeholder="https://..." />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => mutation.mutate()}
                disabled={!name.trim() || !address.trim() || mutation.isPending}
                className="flex-1"
              >
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
              <Button variant="outline" onClick={() => navigate('/owner/buildings')}>
                {t('common.cancel')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </OwnerLayout>
  );
}
