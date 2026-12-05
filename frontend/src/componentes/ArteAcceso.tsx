import type { CSSProperties } from 'react';

// D24: ilustración propia del acceso: las tres capas del icono de SIGER en isométrico, sobre una trama de plano.
const capas = [
  { y: 262, retardo: 0, activa: false },
  { y: 196, retardo: 90, activa: false },
  { y: 130, retardo: 220, activa: true },
];

function Capa({ y, activa }: { y: number; activa: boolean }) {
  const cara = `60,${y} 200,${y - 80} 340,${y} 200,${y + 80}`;
  return (
    <>
      <polygon points={`60,${y} 200,${y + 80} 200,${y + 96} 60,${y + 16}`} className="fill-login-capa-lado" />
      <polygon points={`200,${y + 80} 340,${y} 340,${y + 16} 200,${y + 96}`} className="fill-login-capa-lado opacity-70" />
      <polygon
        points={cara}
        className={activa ? 'fill-login-capa stroke-login-trazo' : 'fill-login-capa stroke-login-trazo-suave'}
        strokeWidth={1.25}
        strokeLinejoin="round"
      />
      {activa && (
        // Módulos del sistema sobre la capa superior, como un plano.
        <g className="stroke-login-trazo-suave" strokeWidth={1} fill="none">
          <polygon points={`110,${y} 200,${y - 52} 290,${y} 200,${y + 52}`} strokeDasharray="4 5" />
          <line x1={155} y1={y - 26} x2={245} y2={y + 26} />
          <line x1={245} y1={y - 26} x2={155} y2={y + 26} />
          <circle cx={200} cy={y} r={5} className="fill-login-trazo stroke-none" />
        </g>
      )}
    </>
  );
}

export function ArteAcceso() {
  return (
    <div data-slot="login-arte" aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <svg className="absolute inset-0 size-full text-login-punto">
        <defs>
          <pattern id="trama-acceso" width="24" height="24" patternUnits="userSpaceOnUse">
            <circle cx="1" cy="1" r="1" fill="currentColor" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#trama-acceso)" />
      </svg>
      <svg viewBox="0 0 400 400" className="relative w-full max-w-lg">
        {capas.map(({ y, retardo, activa }) => (
          <g key={y} data-slot="login-capa" style={{ animationDelay: `${retardo}ms` } as CSSProperties}>
            <Capa y={y} activa={activa} />
          </g>
        ))}
      </svg>
    </div>
  );
}
