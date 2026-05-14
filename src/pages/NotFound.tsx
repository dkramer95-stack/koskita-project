import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, Search, MapPinOff } from 'lucide-react';
import { AppLayout } from '@/components/layout/AppLayout';
import { Button } from '@/components/ui/button';

const NotFound = () => {
  const location = useLocation();

  useEffect(() => {
    console.error('404 Error: User attempted to access non-existent route:', location.pathname);
  }, [location.pathname]);

  return (
    <AppLayout>
      <div className="container flex min-h-[70vh] flex-col items-center justify-center px-4 py-16 text-center">
        <div className="relative mb-6">
          <div className="absolute inset-0 -z-10 rounded-full bg-primary/10 blur-2xl" />
          <div className="flex h-24 w-24 items-center justify-center rounded-3xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-xl">
            <MapPinOff className="h-12 w-12" />
          </div>
        </div>
        <h1 className="text-6xl font-extrabold tracking-tight text-foreground">404</h1>
        <p className="mt-2 text-lg font-semibold text-muted-foreground">
          Halaman ini tidak ditemukan
        </p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground/80">
          Rutenya mungkin pindah, atau kosnya sudah tidak tersedia.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link to="/">
              <Home className="mr-1.5 h-4 w-4" />
              Kembali ke Beranda
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/search">
              <Search className="mr-1.5 h-4 w-4" />
              Cari Kos
            </Link>
          </Button>
        </div>
      </div>
    </AppLayout>
  );
};

export default NotFound;
