import { Link, useNavigate } from 'react-router-dom';
import { Globe, LogOut, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useLanguage } from '@/i18n/LanguageContext';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { NotificationBell } from './NotificationBell';

export function Navbar() {
  const { language, setLanguage, t } = useLanguage();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await supabase.auth.signOut();
    toast.success(t('nav.login') === 'Masuk' ? 'Berhasil keluar' : 'Logged out');
    navigate('/');
  };

  const displayName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || '';

  return (
    <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-lg">
      <div className="container flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
            <span className="text-lg font-extrabold text-primary-foreground">K</span>
          </div>
          <span className="text-xl font-extrabold tracking-tight text-foreground">
            Kos<span className="text-primary">Kita</span>
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <Link to="/assistant" className="hidden sm:block">
            <Button variant="ghost" size="sm" className="gap-1.5 font-semibold">
              <Sparkles className="h-4 w-4 text-primary" />
              {t('nav.assistant')}
            </Button>
          </Link>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
            className="gap-1.5 font-semibold"
          >
            <Globe className="h-4 w-4" />
            {language === 'id' ? 'EN' : 'ID'}
          </Button>

          {!loading && user ? (
            <>
              <NotificationBell />
              <span className="hidden text-sm font-semibold text-foreground sm:inline">
                {displayName}
              </span>
              <Button variant="ghost" size="sm" onClick={handleLogout} className="gap-1.5">
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{t('nav.login') === 'Masuk' ? 'Keluar' : 'Logout'}</span>
              </Button>
            </>
          ) : !loading ? (
            <>
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  {t('nav.login')}
                </Button>
              </Link>
              <Link to="/signup">
                <Button size="sm" className="font-semibold">
                  {t('nav.signup')}
                </Button>
              </Link>
            </>
          ) : null}
        </div>
      </div>
    </header>
  );
}
