import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export function usePrefetchUnit() {
  const qc = useQueryClient();
  return useCallback(
    (unitId: string) => {
      qc.prefetchQuery({
        queryKey: ['unit', unitId],
        queryFn: async () => {
          const { data, error } = await supabase
            .from('units')
            .select('*')
            .eq('id', unitId)
            .single();
          if (error) throw error;
          return data;
        },
        staleTime: 30_000,
      });
    },
    [qc]
  );
}
