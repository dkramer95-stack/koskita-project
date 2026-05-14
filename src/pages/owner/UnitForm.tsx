import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/i18n/LanguageContext';
import { OwnerLayout } from '@/components/layout/OwnerLayout';
import { PhotoUploader } from '@/components/owner/PhotoUploader';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ArrowLeft, Loader2, X } from 'lucide-react';
import { toast } from 'sonner';

const AMENITY_OPTIONS = ['WiFi', 'AC', 'Kamar Mandi Dalam', 'Dapur', 'Parking', 'Laundry', 'Security'];

export default function UnitForm() {
  const { buildingId, unitId } = useParams();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const queryClient = useQueryClient();
  const isEdit = unitId && unitId !== 'new';

  const [name, setName] = useState('');
  const [roomType, setRoomType] = useState('Single');
  const [sizeSqm, setSizeSqm] = useState('');
  const [priceMonthly, setPriceMonthly] = useState('');
  const [deposit, setDeposit] = useState('');
  const [utilities, setUtilities] = useState('');
  const [status, setStatus] = useState('available');
  const [amenities, setAmenities] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);

  const { data: unit, isLoading } = useQuery({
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
    enabled: !!isEdit,
  });

  useEffect(() => {
    if (unit) {
      setName(unit.name);
      setRoomType(unit.room_type);
      setSizeSqm(unit.size_sqm?.toString() ?? '');
      setPriceMonthly(unit.price_monthly.toString());
      setDeposit(unit.deposit?.toString() ?? '');
      setUtilities(unit.utilities?.toString() ?? '');
      setStatus(unit.status);
      setAmenities(unit.amenities ?? []);
      setPhotos(unit.photos ?? []);
    }
  }, [unit]);

  const toggleAmenity = (a: string) => {
    setAmenities((prev) => prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]);
  };

  const mutation = useMutation({
    mutationFn: async () => {
      const payload = {
        building_id: buildingId!,
        name: name.trim(),
        room_type: roomType,
        size_sqm: sizeSqm ? parseFloat(sizeSqm) : null,
        price_monthly: parseInt(priceMonthly),
        deposit: deposit ? parseInt(deposit) : 0,
        utilities: utilities ? parseInt(utilities) : 0,
        status: status as 'available' | 'occupied' | 'maintenance',
        amenities,
        photos,
      };

      if (isEdit) {
        const { error } = await supabase.from('units').update(payload).eq('id', unitId!);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('units').insert(payload);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['building-units', buildingId] });
      toast.success(t('owner.saved'));
      navigate(`/owner/buildings/${buildingId}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isEdit && isLoading) {
    return <OwnerLayout><p>{t('common.loading')}</p></OwnerLayout>;
  }

  return (
    <OwnerLayout>
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate(`/owner/buildings/${buildingId}`)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <h1 className="text-2xl font-extrabold">
            {isEdit ? t('owner.edit_unit') : t('owner.add_unit')}
          </h1>
        </div>

        <Card className="border-0 shadow-sm">
          <CardContent className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('owner.unit_name')}</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Kamar 101" />
              </div>
              <div className="space-y-2">
                <Label>{t('owner.room_type')}</Label>
                <Select value={roomType} onValueChange={setRoomType}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Single">Single</SelectItem>
                    <SelectItem value="Double">Double</SelectItem>
                    <SelectItem value="Suite">Suite</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t('owner.size')}</Label>
                <Input type="number" value={sizeSqm} onChange={(e) => setSizeSqm(e.target.value)} placeholder="16" />
              </div>
              <div className="space-y-2">
                <Label>{t('owner.status')}</Label>
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">{t('listing.available')}</SelectItem>
                    <SelectItem value="occupied">Occupied</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>{t('owner.price')} (Rp)</Label>
                <Input type="number" value={priceMonthly} onChange={(e) => setPriceMonthly(e.target.value)} placeholder="2500000" />
              </div>
              <div className="space-y-2">
                <Label>{t('owner.deposit_label')} (Rp)</Label>
                <Input type="number" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="2500000" />
              </div>
              <div className="space-y-2">
                <Label>{t('owner.utilities_label')} (Rp)</Label>
                <Input type="number" value={utilities} onChange={(e) => setUtilities(e.target.value)} placeholder="350000" />
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('owner.amenities')}</Label>
              <div className="flex flex-wrap gap-2">
                {AMENITY_OPTIONS.map((a) => (
                  <Badge
                    key={a}
                    variant={amenities.includes(a) ? 'default' : 'outline'}
                    className="cursor-pointer select-none"
                    onClick={() => toggleAmenity(a)}
                  >
                    {a}
                    {amenities.includes(a) && <X className="ml-1 h-3 w-3" />}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label>{t('owner.photos')}</Label>
              <PhotoUploader photos={photos} onPhotosChange={setPhotos} folder={`units/${buildingId}`} />
            </div>

            <div className="flex gap-3 pt-2">
              <Button
                onClick={() => mutation.mutate()}
                disabled={!name.trim() || !priceMonthly || mutation.isPending}
                className="flex-1"
              >
                {mutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {t('common.save')}
              </Button>
              <Button variant="outline" onClick={() => navigate(`/owner/buildings/${buildingId}`)}>
                {t('common.cancel')}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </OwnerLayout>
  );
}
