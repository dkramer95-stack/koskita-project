import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PhotoGalleryProps {
  photos: string[];
  name: string;
}

export function PhotoGallery({ photos, name }: PhotoGalleryProps) {
  const [current, setCurrent] = useState(0);
  const images = photos.length > 0 ? photos : [
    'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&h=600&fit=crop',
  ];

  const prev = () => setCurrent((c) => (c === 0 ? images.length - 1 : c - 1));
  const next = () => setCurrent((c) => (c === images.length - 1 ? 0 : c + 1));

  return (
    <div className="relative aspect-[16/10] w-full overflow-hidden bg-muted md:aspect-[16/9] md:rounded-xl">
      <img
        src={images[current]}
        alt={`${name} - ${current + 1}`}
        className="h-full w-full object-cover transition-opacity duration-300"
      />

      {images.length > 1 && (
        <>
          <button
            onClick={prev}
            className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/80 shadow-md backdrop-blur-sm transition-colors hover:bg-card"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            onClick={next}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-card/80 shadow-md backdrop-blur-sm transition-colors hover:bg-card"
          >
            <ChevronRight className="h-5 w-5" />
          </button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {images.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={cn(
                  'h-2 rounded-full transition-all',
                  i === current ? 'w-6 bg-primary-foreground' : 'w-2 bg-primary-foreground/50'
                )}
              />
            ))}
          </div>
        </>
      )}

      <div className="absolute right-3 bottom-3 rounded-lg bg-card/80 px-2.5 py-1 text-xs font-semibold backdrop-blur-sm">
        {current + 1} / {images.length}
      </div>
    </div>
  );
}
