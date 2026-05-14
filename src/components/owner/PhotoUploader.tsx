import { useState, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/i18n/LanguageContext';
import { Button } from '@/components/ui/button';
import { Upload, X, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

interface PhotoUploaderProps {
  photos: string[];
  onPhotosChange: (photos: string[]) => void;
  folder: string;
  maxPhotos?: number;
}

export function PhotoUploader({ photos, onPhotosChange, folder, maxPhotos = 10 }: PhotoUploaderProps) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [uploading, setUploading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || !user) return;

    setUploading(true);
    const newPhotos = [...photos];

    for (const file of Array.from(files)) {
      if (newPhotos.length >= maxPhotos) break;
      const ext = file.name.split('.').pop();
      const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;

      // SECURITY: 'property-photos' is a PUBLIC bucket — files uploaded here are
      // accessible by direct URL with no auth. ONLY upload listing photos here.
      // NEVER upload sensitive documents (contracts, IDs, payment info, etc.).
      const { error } = await supabase.storage.from('property-photos').upload(path, file);
      if (error) {
        toast.error(error.message);
        continue;
      }
      const { data: { publicUrl } } = supabase.storage.from('property-photos').getPublicUrl(path);
      newPhotos.push(publicUrl);
    }

    onPhotosChange(newPhotos);
    setUploading(false);
    if (inputRef.current) inputRef.current.value = '';
  };

  const removePhoto = (index: number) => {
    onPhotosChange(photos.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {photos.map((url, i) => (
          <div key={i} className="group relative h-24 w-24 overflow-hidden rounded-lg border">
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button
              type="button"
              onClick={() => removePhoto(i)}
              className="absolute right-1 top-1 rounded-full bg-destructive p-1 text-destructive-foreground opacity-0 transition-opacity group-hover:opacity-100"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        ))}
        {photos.length < maxPhotos && (
          <Button
            type="button"
            variant="outline"
            className="h-24 w-24 flex-col gap-1 rounded-lg border-dashed"
            onClick={() => inputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Upload className="h-5 w-5" />}
            <span className="text-[10px]">{t('owner.upload_photos')}</span>
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleUpload}
      />
    </div>
  );
}
