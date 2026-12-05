import { useState, type FormEvent } from 'react';
import { AppBrand } from '@/componentes/AppBrand';
import { Alert, AlertDescription } from '@/componentes/ui/alert';
import { Button } from '@/componentes/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/componentes/ui/field';
import { Input } from '@/componentes/ui/input';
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
    <main data-slot="login" className="flex min-h-svh flex-col items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-sm flex-col gap-section rounded-lg border bg-card p-6 shadow-sm sm:p-8">
        <div className="text-primary">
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
              <Alert variant="destructive">
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <Button type="submit" disabled={enviando}>
              {enviando ? 'Ingresando…' : 'Ingresar'}
            </Button>
          </FieldGroup>
        </form>
      </div>
    </main>
  );
}
