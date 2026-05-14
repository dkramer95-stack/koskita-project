import { Link, useLocation } from 'react-router-dom';
import { Home, Search, Heart, UserCircle } from 'lucide-react';
import { useLanguage } from '@/i18n/LanguageContext';
import { cn } from '@/lib/utils';

const navItems = [
  { key: 'nav.home' as const, icon: Home, path: '/' },
  { key: 'nav.search' as const, icon: Search, path: '/search' },
  { key: 'nav.saved' as const, icon: Heart, path: '/saved' },
  { key: 'nav.profile' as const, icon: UserCircle, path: '/profile' },
];

export function BottomNav() {
  const { t } = useLanguage();
  const location = useLocation();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t bg-card/95 backdrop-blur-lg md:hidden">
      <div className="flex h-16 items-center justify-around px-2">
        {navItems.map(({ key, icon: Icon, path }) => {
          const isActive = location.pathname === path;
          return (
            <Link
              key={path}
              to={path}
              className={cn(
                'flex flex-col items-center gap-0.5 px-3 py-1 text-xs transition-colors',
                isActive ? 'text-primary font-semibold' : 'text-muted-foreground'
              )}
            >
              <Icon className={cn('h-5 w-5', isActive && 'stroke-[2.5]')} />
              <span>{t(key)}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
