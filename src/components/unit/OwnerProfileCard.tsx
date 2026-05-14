import { UserCircle, Phone, MessageCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface OwnerProfileCardProps {
  name: string | null;
  phone: string | null;
  avatarUrl: string | null;
}

export function OwnerProfileCard({ name, phone, avatarUrl }: OwnerProfileCardProps) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="flex items-center gap-4 p-4">
        {avatarUrl ? (
          <img src={avatarUrl} alt={name || ''} className="h-12 w-12 rounded-full object-cover" />
        ) : (
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <UserCircle className="h-7 w-7 text-primary" />
          </div>
        )}
        <div className="flex-1">
          <p className="font-bold">{name || 'Owner'}</p>
          <p className="text-xs text-muted-foreground">Pemilik Kos</p>
        </div>
        <div className="flex gap-2">
          {phone && (
            <Button size="icon" variant="outline" className="h-9 w-9 rounded-full" asChild>
              <a href={`tel:${phone}`}><Phone className="h-4 w-4" /></a>
            </Button>
          )}
          <Button size="icon" variant="outline" className="h-9 w-9 rounded-full" asChild>
            <a href={phone ? `https://wa.me/${phone.replace(/\D/g, '')}` : '#'}>
              <MessageCircle className="h-4 w-4" />
            </a>
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
