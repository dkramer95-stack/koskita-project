import { useLanguage } from '@/i18n/LanguageContext';
import { Card, CardContent } from '@/components/ui/card';
import { Building2, DoorOpen, CheckCircle2, Clock } from 'lucide-react';

interface BuildingStatsProps {
  totalUnits: number;
  availableUnits: number;
  occupiedUnits: number;
  maintenanceUnits: number;
}

export function BuildingStats({ totalUnits, availableUnits, occupiedUnits, maintenanceUnits }: BuildingStatsProps) {
  const { t } = useLanguage();
  const occupancyRate = totalUnits > 0 ? Math.round((occupiedUnits / totalUnits) * 100) : 0;

  const stats = [
    { label: 'Total', value: totalUnits, icon: Building2, color: 'text-foreground' },
    { label: t('listing.available'), value: availableUnits, icon: DoorOpen, color: 'text-primary' },
    { label: 'Occupied', value: occupiedUnits, icon: CheckCircle2, color: 'text-accent' },
    { label: 'Maintenance', value: maintenanceUnits, icon: Clock, color: 'text-muted-foreground' },
  ];

  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold">{t('listing.units')}</h3>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            {occupancyRate}% {t('owner.occupancy').toLowerCase()}
          </span>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {stats.map((s) => (
            <div key={s.label} className="flex flex-col items-center gap-1 rounded-lg bg-muted/50 p-2.5">
              <s.icon className={`h-4 w-4 ${s.color}`} />
              <span className="text-lg font-extrabold">{s.value}</span>
              <span className="text-[10px] text-muted-foreground">{s.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
