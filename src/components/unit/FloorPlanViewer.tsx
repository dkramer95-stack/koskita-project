import { useState } from 'react';
import { Maximize2, X } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';

interface FloorPlanViewerProps {
  url: string | null;
}

export function FloorPlanViewer({ url }: FloorPlanViewerProps) {
  const { t } = useLanguage();
  const [expanded, setExpanded] = useState(false);

  if (!url) return null;

  return (
    <>
      <div className="relative overflow-hidden rounded-xl border bg-card">
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h3 className="text-sm font-bold">{t('listing.floor_plan')}</h3>
          <button
            onClick={() => setExpanded(true)}
            className="flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
        <div className="p-4">
          <img src={url} alt="Floor plan" className="w-full rounded-lg object-contain" loading="lazy" />
        </div>
      </div>

      {expanded && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-foreground/80 p-4 backdrop-blur-sm"
          onClick={() => setExpanded(false)}
        >
          <button className="absolute right-4 top-4 rounded-full bg-card p-2 shadow-lg">
            <X className="h-5 w-5" />
          </button>
          <img
            src={url}
            alt="Floor plan"
            className="max-h-[90vh] max-w-[90vw] rounded-xl bg-card object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </>
  );
}
