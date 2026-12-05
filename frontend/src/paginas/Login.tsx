import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { AppBrand } from '@/componentes/AppBrand';
import { Alert, AlertDescription } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/componentes/ui/field';
import { Input } from '@/componentes/ui/input';
import { ArteAcceso } from '@/componentes/ArteAcceso';
import { api, leerErrorApi, sesionGuardada } from '../api/cliente';
import type { Usuario } from '../tipos';

/** Inicio de sesión (MOD-01, EDU-0017). */
export default function Login({ alIngresar }: { alIngresar: (u: Usuario) => void }) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [verContrasena, setVerContrasena] = useState(false);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const r = await api.post<{ token: string; usuario: Usuario }>('/auth/login', { usuario, contrasena });
      sesionGuardada.guardar(r.data.token);
      alIngresar(r.data.usuario);
    } catch (err) {
      setError(leerErrorApi(err).mensaje);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <main data-slot="login" className="grid min-h-svh bg-card lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
      {/* D24: panel con ilustración propia; en móvil solo queda el formulario. */}
      <aside className="relative hidden overflow-hidden bg-login-panel p-12 text-login-texto lg:flex lg:flex-col lg:justify-between">
        <ArteAcceso />
        <AppBrand className="relative" />
        <p className="relative text-xs text-login-texto-suave">© {new Date().getFullYear()} SIGER</p>
      </aside>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-10">
          <div className="text-primary lg:hidden">
            <AppBrand />
          </div>
          <form onSubmit={enviar} className="flex flex-col gap-8">
            <div className="flex flex-col gap-2">
              <h1 data-slot="login-title" className="text-2xl font-semibold">
                Iniciar sesión
              </h1>
              <p className="text-sm text-muted-foreground">Ingresa con tu usuario y contraseña de SIGER.</p>
            </div>
            <FieldGroup className="gap-field">
              <Field>
                <FieldLabel htmlFor="login-usuario">Usuario</FieldLabel>
                <div className="relative">
                  <UserRound aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-usuario"
                    className="h-10 pl-9"
                    value={usuario}
                    onChange={(e) => setUsuario(e.target.value)}
                    autoFocus
                    autoComplete="username"
                  />
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="login-contrasena">Contraseña</FieldLabel>
                <div className="relative">
                  <LockKeyhole aria-hidden="true" strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    id="login-contrasena"
                    type={verContrasena ? 'text' : 'password'}
                    className="h-10 pr-10 pl-9"
                    value={contrasena}
                    onChange={(e) => setContrasena(e.target.value)}
                    autoComplete="current-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={verContrasena}
                    className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
                    onClick={() => setVerContrasena((v) => !v)}
                  >
                    {verContrasena ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </Button>
                </div>
              </Field>
              {error && (
                <Alert variant="destructive" className="animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="lg" className="mt-2" disabled={enviando}>
                {enviando ? 'Ingresando…' : 'Ingresar'}
              </Button>
            </FieldGroup>
          </form>
        </div>
      </div>
    </main>
  );
}
