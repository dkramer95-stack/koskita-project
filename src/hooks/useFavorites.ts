import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export function useFavoriteIds() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['favorites', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('favorites')
        .select('unit_id')
        .eq('user_id', user!.id);
      if (error) throw error;
      return new Set(data.map((r) => r.unit_id));
    },
    enabled: !!user,
  });
}

export function useFavorites() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['favorites-full', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('favorites')
        .select('unit_id, created_at, units!inner(*, buildings!inner(id, name, address, photos))')
        .eq('user_id', user!.id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export function useToggleFavorite() {
  const { user } = useAuth();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ unitId, isFavorite }: { unitId: string; isFavorite: boolean }) => {
      if (!user) throw new Error('not authenticated');
      if (isFavorite) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('unit_id', unitId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({ user_id: user.id, unit_id: unitId });
        if (error) throw error;
      }
    },
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['favorites', user?.id] });
      qc.invalidateQueries({ queryKey: ['favorites-full', user?.id] });
      toast.success(vars.isFavorite ? 'Dihapus dari Tersimpan' : 'Disimpan');
    },
    onError: () => toast.error('Gagal menyimpan. Silakan login dulu.'),
  });
}
