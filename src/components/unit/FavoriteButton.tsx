import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useFavoriteIds, useToggleFavorite } from '@/hooks/useFavorites';
import { cn } from '@/lib/utils';

interface Props {
  unitId: string;
  className?: string;
  size?: 'sm' | 'md';
}

export function FavoriteButton({ unitId, className, size = 'md' }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data: ids } = useFavoriteIds();
  const toggle = useToggleFavorite();
  const isFav = !!ids?.has(unitId);
  const dim = size === 'sm' ? 'h-7 w-7' : 'h-9 w-9';
  const icon = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4';

  return (
    <button
      type="button"
      aria-label={isFav ? 'Remove from saved' : 'Save listing'}
      aria-pressed={isFav}
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        if (!user) {
          navigate('/login');
          return;
        }
        toggle.mutate({ unitId, isFavorite: isFav });
      }}
      className={cn(
        'flex items-center justify-center rounded-full bg-background/90 shadow-sm backdrop-blur transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        dim,
        className
      )}
    >
      <Heart
        className={cn(
          icon,
          'transition-colors',
          isFav ? 'fill-destructive text-destructive' : 'text-foreground'
        )}
      />
    </button>
  );
}
