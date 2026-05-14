import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export function useWaitlist(buildingId: string | undefined, unitId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const scopeId = unitId ?? buildingId;

  const { data: isOnWaitlist, isLoading: waitlistLoading } = useQuery({
    queryKey: ['waitlist-status', scopeId, user?.id],
    queryFn: async () => {
      let q = supabase.from('waitlist').select('id').eq('tenant_id', user!.id);
      q = unitId ? q.eq('unit_id', unitId) : q.eq('building_id', buildingId!).is('unit_id', null);
      const { data } = await q.maybeSingle();
      return !!data;
    },
    enabled: !!user && !!scopeId,
  });

  const { data: waitlistCount } = useQuery({
    queryKey: ['waitlist-count', scopeId],
    queryFn: async () => {
      let q = supabase.from('waitlist').select('id', { count: 'exact', head: true });
      q = unitId ? q.eq('unit_id', unitId) : q.eq('building_id', buildingId!);
      const { count } = await q;
      return count ?? 0;
    },
    enabled: !!scopeId,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['waitlist-status', scopeId] });
    queryClient.invalidateQueries({ queryKey: ['waitlist-count', scopeId] });
  };

  const joinWaitlist = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from('waitlist').insert({
        building_id: buildingId!,
        tenant_id: user!.id,
        unit_id: unitId ?? null,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success('Berhasil bergabung ke waiting list! Kami akan memberitahu saat unit tersedia.');
    },
    onError: () => toast.error('Gagal bergabung ke waiting list'),
  });

  const leaveWaitlist = useMutation({
    mutationFn: async () => {
      let q = supabase.from('waitlist').delete().eq('tenant_id', user!.id);
      q = unitId ? q.eq('unit_id', unitId) : q.eq('building_id', buildingId!).is('unit_id', null);
      const { error } = await q;
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      toast.success('Berhasil keluar dari waiting list');
    },
    onError: () => toast.error('Gagal keluar dari waiting list'),
  });

  return {
    isOnWaitlist: isOnWaitlist ?? false,
    waitlistLoading,
    waitlistCount: waitlistCount ?? 0,
    joinWaitlist,
    leaveWaitlist,
  };
}
