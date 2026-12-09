import { ArrowBigUpIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { api, leerErrorApi, sesionGuardada } from '../api/cliente';
import { Alerta } from '@/componentes/Alerta';
import { DemoSiger } from '@/componentes/DemoSiger';
import { IconoSiger } from '@/componentes/IconoSiger';
import { SelectorTema } from '@/componentes/SelectorTema';
import { Button } from '@/componentes/ui/button';
import { Input } from '@/componentes/ui/input';
import { Label } from '@/componentes/ui/label';
import { Spinner } from '@/componentes/ui/spinner';
import type { Usuario } from '../tipos';

/** Inicio de sesión (MOD-01, EDU-0017): formulario a la izquierda y demostración animada a la derecha. */
export default function Login({ alIngresar }: { alIngresar: (u: Usuario) => void }) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [verContrasena, setVerContrasena] = useState(false);
  const [mayusculas, setMayusculas] = useState(false);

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

  // Bloq Mayús solo se detecta con teclado; al salir del campo el aviso se oculta.
  const revisarMayusculas = (e: KeyboardEvent<HTMLInputElement>) => setMayusculas(e.getModifierState('CapsLock'));

  return (
    <main className="grid min-h-dvh grid-cols-1 min-[960px]:h-dvh min-[960px]:grid-cols-[minmax(0,480px)_minmax(0,1fr)]">
      <section
        aria-label="Inicio de sesión"
        className="flex min-h-dvh flex-col gap-6 overflow-y-auto bg-background px-5 py-4 min-[640px]:px-8 min-[640px]:py-5"
      >
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-base font-bold tracking-tight">
            <IconoSiger />
            SIGER
          </div>
          <div className="flex-1" />
          <SelectorTema />
        </div>

        <div className="grid flex-1 content-center justify-items-center">
          <div className="grid w-full max-w-[360px] gap-6">
            <div className="grid gap-2">
              <h1 className="text-balance text-[28px] leading-9 font-bold tracking-[-0.02em] min-[640px]:text-2xl">Inicia sesión</h1>
              <p className="text-base text-muted-foreground">Sistema Integral de Gestión Rider</p>
            </div>

            {error && <Alerta tono="error">{error}</Alerta>}

            <form onSubmit={enviar} className="grid gap-4" noValidate>
              <div className="grid gap-1.5">
                <Label htmlFor="login-usuario">Usuario</Label>
                <Input
                  id="login-usuario"
                  className="h-10"
                  value={usuario}
                  onChange={(e) => {
                    setUsuario(e.target.value);
                    setError(null);
                  }}
                  aria-invalid={error ? true : undefined}
                  placeholder="Ej. ana.quispe"
                  spellCheck={false}
                  autoFocus
                  autoComplete="username"
                />
              </div>
              <div className="grid gap-1.5">
                <Label htmlFor="login-contrasena">Contraseña</Label>
                <div className="relative">
                  <Input
                    id="login-contrasena"
                    className="h-10 pr-11"
                    type={verContrasena ? 'text' : 'password'}
                    value={contrasena}
                    onChange={(e) => {
                      setContrasena(e.target.value);
                      setError(null);
                    }}
                    onKeyDown={revisarMayusculas}
                    onKeyUp={revisarMayusculas}
                    onBlur={() => setMayusculas(false)}
                    aria-invalid={error ? true : undefined}
                    autoComplete="current-password"
                  />
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="absolute top-1 right-1 size-8 text-muted-foreground"
                    aria-label={verContrasena ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                    aria-pressed={verContrasena}
                    onClick={() => setVerContrasena((v) => !v)}
                  >
                    {verContrasena ? <EyeOffIcon aria-hidden="true" /> : <EyeIcon aria-hidden="true" />}
                  </Button>
                </div>
                {mayusculas && (
                  <span className="flex w-fit items-center gap-1 rounded-sm bg-tono-amarillo px-2 py-0.5 text-xs text-tono-amarillo-texto">
                    <ArrowBigUpIcon aria-hidden="true" className="size-3.5" />
                    Bloq Mayús está activado
                  </span>
                )}
              </div>
              <Button type="submit" className="h-10 w-full" disabled={enviando}>
                {enviando && <Spinner className="size-3.5" aria-hidden="true" role={undefined} aria-label={undefined} />}
                {enviando ? 'Ingresando…' : 'Ingresar'}
              </Button>
            </form>

            <p className="text-center text-muted-foreground">¿Sin acceso? Pide tu cuenta al administrador.</p>
          </div>
        </div>

        <p className="text-xs text-muted-foreground">© 2026 SIGER · Taller y tienda de motos</p>
      </section>

      <DemoSiger />
    </main>
  );
}
