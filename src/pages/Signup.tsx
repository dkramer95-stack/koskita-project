import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/i18n/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';
import { Home, UserCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

type Role = 'tenant' | 'owner';

export default function Signup() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [step, setStep] = useState<'role' | 'form'>('role');
  const [role, setRole] = useState<Role>('tenant');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: window.location.origin,
        // SECURITY: Never send role from client. All new users default to 'tenant'.
        // Owner role must be granted through a privileged backend flow.
        data: { full_name: fullName, phone },
      },
    });
    setLoading(false);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: '✓', description: 'Check your email to confirm your account.' });
      navigate('/login');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary/10 via-background to-accent/10 px-4 py-8">
      <Card className="w-full max-w-md border-0 shadow-xl">
        <CardHeader className="text-center">
          <Link to="/" className="mx-auto mb-2 flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary">
              <span className="text-lg font-extrabold text-primary-foreground">K</span>
            </div>
            <span className="text-xl font-extrabold">Kos<span className="text-primary">Kita</span></span>
          </Link>
          <CardTitle className="text-2xl">{t('auth.signup')}</CardTitle>
        </CardHeader>
        <CardContent>
          {step === 'role' ? (
            <div className="space-y-4">
              <p className="text-center text-sm text-muted-foreground">{t('auth.role.title')}</p>
              <div className="grid grid-cols-2 gap-3">
                {([
                  { value: 'tenant' as Role, icon: UserCircle, label: t('auth.role.tenant'), desc: t('auth.role.tenant_desc') },
                  { value: 'owner' as Role, icon: Home, label: t('auth.role.owner'), desc: t('auth.role.owner_desc') },
                ]).map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setRole(option.value)}
                    className={cn(
                      'flex flex-col items-center gap-2 rounded-xl border-2 p-5 transition-all',
                      role === option.value
                        ? 'border-primary bg-primary/5 shadow-sm'
                        : 'border-border hover:border-primary/30'
                    )}
                  >
                    <option.icon className={cn('h-8 w-8', role === option.value ? 'text-primary' : 'text-muted-foreground')} />
                    <span className="text-sm font-bold">{option.label}</span>
                    <span className="text-xs text-muted-foreground">{option.desc}</span>
                  </button>
                ))}
              </div>
              <Button className="w-full font-semibold" onClick={() => setStep('form')}>
                {t('common.next')}
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="fullName">{t('auth.full_name')}</Label>
                <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">{t('auth.phone')}</Label>
                <Input id="phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+62" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t('auth.email')}</Label>
                <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">{t('auth.password')}</Label>
                <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
              </div>
              <Button type="submit" className="w-full font-semibold" disabled={loading}>
                {loading ? t('common.loading') : t('auth.signup')}
              </Button>
              <Button type="button" variant="ghost" className="w-full" onClick={() => setStep('role')}>
                {t('common.back')}
              </Button>
            </form>
          )}
          <p className="mt-4 text-center text-sm text-muted-foreground">
            {t('auth.has_account')}{' '}
            <Link to="/login" className="font-semibold text-primary hover:underline">
              {t('auth.login')}
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
