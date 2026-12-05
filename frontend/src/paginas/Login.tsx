import { useState, type FormEvent } from 'react';
import { AppBrand } from '@/componentes/AppBrand';
import { Alert, AlertDescription } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/componentes/ui/field';
import { Input } from '@/componentes/ui/input';
import { AREAS } from '@/config/navegacion';
import { api, leerErrorApi, sesionGuardada } from '../api/cliente';
import type { Usuario } from '../tipos';

/** Inicio de sesión (MOD-01, EDU-0017). */
export default function Login({ alIngresar }: { alIngresar: (u: Usuario) => void }) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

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
    <main data-slot="login" className="grid min-h-svh bg-card lg:grid-cols-2">
      {/* D16: contenido real del sistema, no decoración; en móvil solo queda el formulario. */}
      <aside className="hidden flex-col justify-between gap-12 bg-sidebar p-12 text-sidebar-foreground lg:flex">
        <AppBrand />
        <div className="flex max-w-md flex-col gap-6">
          <p className="text-3xl font-semibold text-balance">Ventas, taller, inventario y finanzas en un solo sistema.</p>
          <ul data-slot="areas-sistema" aria-label="Áreas del sistema" className="grid grid-cols-2 gap-x-8 text-sm text-sidebar-muted">
            {AREAS.map((area) => (
              <li key={area} className="border-t border-sidebar-border py-2.5">{area}</li>
            ))}
          </ul>
        </div>
      </aside>
      <div className="flex items-center justify-center px-6 py-12">
        <div className="flex w-full max-w-sm flex-col gap-8">
          <div className="text-primary lg:hidden">
            <AppBrand />
          </div>
          <form onSubmit={enviar}>
            <FieldGroup className="gap-field">
              <h1 data-slot="login-title" className="text-2xl font-semibold">
                Iniciar sesión
              </h1>
              <Field>
                <FieldLabel htmlFor="login-usuario">Usuario</FieldLabel>
                <Input
                  id="login-usuario"
                  value={usuario}
                  onChange={(e) => setUsuario(e.target.value)}
                  autoFocus
                  autoComplete="username"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="login-contrasena">Contraseña</FieldLabel>
                <Input
                  id="login-contrasena"
                  type="password"
                  value={contrasena}
                  onChange={(e) => setContrasena(e.target.value)}
                  autoComplete="current-password"
                />
              </Field>
              {error && (
                <Alert variant="destructive" className="animate-in fade-in-0 slide-in-from-bottom-1 duration-base ease-out">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              <Button type="submit" size="lg" disabled={enviando}>
                {enviando ? 'Ingresando…' : 'Ingresar'}
              </Button>
            </FieldGroup>
          </form>
        </div>
      </div>
    </main>
  );
}
