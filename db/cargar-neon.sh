#!/usr/bin/env bash
# Carga db/init/*.sql en una base vacía (Neon), en el mismo orden que Docker. Uso: ver Docs/despliegue.md.
set -euo pipefail

# La cadena va en una variable de entorno para que no quede en el historial de la terminal.
if [[ -z "${DATABASE_URL:-}" ]]; then
  echo "Falta DATABASE_URL. Ejemplo: read -rs DATABASE_URL && export DATABASE_URL && $0" >&2
  exit 1
fi

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/init" && pwd)"

# Volver a cargar los scripts sobre una base con datos duplicaría registros o fallaría a medias.
if [[ "$(psql "$DATABASE_URL" -tAc "SELECT to_regclass('public.tab_usuario') IS NOT NULL")" == "t" ]]; then
  echo "La base ya tiene el esquema de SIGER; no se carga nada." >&2
  exit 1
fi

# LC_ALL=C ordena los nombres como Docker (001, 002, ..., 070).
while IFS= read -r archivo; do
  echo "→ $(basename "$archivo")"
  psql "$DATABASE_URL" -q -v ON_ERROR_STOP=1 -f "$archivo"
done < <(LC_ALL=C ls -1 "$DIR"/*.sql)

echo "Listo: $(LC_ALL=C ls -1 "$DIR"/*.sql | wc -l) scripts aplicados."
