#!/usr/bin/env bash
# Reproduce los escenarios de la matriz de pruebas de la célula A con Docker Compose:
# levanta PostgreSQL, servicio-catalogo y marketplace-frontend, provoca cada falla y guarda
# las salidas con hora y tiempos medidos en $SALIDA (por omisión ./ejecucion).
#
# Uso (desde cualquier carpeta, con Docker en marcha):
#   bash marketplace-integracion/evidencias/hito-2/celula-a/escenarios.sh
#
# Requisitos: docker compose, curl y python3. Opcionales: go (precio copiado), node
# (tiempo hasta «no disponible») y Chrome o Chromium (lo que ve el navegador).
# No usa el .env del usuario ni Supabase: genera una configuración local y temporal.
set -uo pipefail

AQUI=$(cd "$(dirname "$0")" && pwd)
INTEG=$(cd "$AQUI/../../.." && pwd)
RAIZ=$(cd "$INTEG/.." && pwd)
SALIDA=${SALIDA:-$AQUI/ejecucion}
CATALOGO=http://localhost:8081
FRONTEND=http://localhost:8080
mkdir -p "$SALIDA"
rm -f "$SALIDA"/*.txt "$SALIDA"/*.html "$SALIDA"/resultados.tsv
TRABAJO=$(mktemp -d)
PY=$(command -v python3 || command -v python)
CHROME=$(command -v google-chrome || command -v chromium || command -v chromium-browser || true)

# Nunca apuntar a Supabase desde una prueba automática (enunciado §3).
unset CATALOGO_PGHOST CATALOGO_PGPORT CATALOGO_PGDATABASE CATALOGO_PGUSER CATALOGO_PGPASSWORD \
  CATALOGO_PGSSLMODE CATALOGO_PGSSLROOTCERT CATALOGO_LATENCIA_EXTRA
CLAVE=$(od -An -N12 -tx1 /dev/urandom | tr -d ' \n')
cat > "$TRABAJO/escenarios.env" <<EOF
POSTGRES_USER=curso
POSTGRES_PASSWORD=$CLAVE
RABBITMQ_USER=curso
RABBITMQ_PASSWORD=$CLAVE
EOF
mkdir -p "$TRABAJO/config"
cp "$INTEG/frontend/config.json" "$TRABAJO/config/config.json"
export ESCENARIOS_CONFIG_DIR="$TRABAJO/config"
DC=(docker compose -p escenarios-celula-a --env-file "$TRABAJO/escenarios.env"
  -f "$INTEG/compose.yaml" -f "$AQUI/compose.escenarios.yaml")

limpiar() {
  "${DC[@]}" logs --no-color --timestamps servicio-catalogo frontend postgres > "$SALIDA/logs-compose.txt" 2>&1
  "${DC[@]}" down -v --remove-orphans > /dev/null 2>&1
  rm -rf "$TRABAJO"
}
trap limpiar EXIT

ahora() { date -u +%Y-%m-%dT%H:%M:%S.%3NZ; }
# registrar <n> <escenario> <esperado> <obtenido> <cumple|no cumple|no ejecutado>
registrar() {
  printf '%s\t%s\t%s\t%s\t%s\n' "$1" "$2" "$3" "$4" "$5" >> "$SALIDA/resultados.tsv"
  printf '[%s] %s · %s\n' "$5" "$2" "$4"
}
# pedir <archivo> <url> [cabeceras curl...] -> imprime "codigo segundos"
pedir() {
  local archivo=$1 url=$2; shift 2
  curl -s -o "$TRABAJO/cuerpo" -D "$TRABAJO/cabeceras" -w '%{http_code} %{time_total}' "$@" "$url"
  {
    echo "# $(ahora)  GET $url"
    tr -d '\r' < "$TRABAJO/cabeceras"
    cat "$TRABAJO/cuerpo"; echo; echo
  } >> "$SALIDA/$archivo"
}
cabecera() { tr -d '\r' < "$TRABAJO/cabeceras" | awk -v n="$1" 'tolower($1)==tolower(n)":" {print $2}'; }
campo() { "$PY" -c 'import json,sys; print(json.load(open(sys.argv[1])).get(sys.argv[2],""))' "$TRABAJO/cuerpo" "$1" 2>/dev/null; }
esperar_ready() {
  local limite=$1 inicio
  inicio=$(date +%s.%N)
  for _ in $(seq 1 $((limite * 4))); do
    [ "$(curl -s -o /dev/null -w '%{http_code}' "$CATALOGO/ready")" = 200 ] && break
    sleep 0.25
  done
  awk -v a="$inicio" -v b="$(date +%s.%N)" 'BEGIN {printf "%.2f", b-a}'
}
contenedor() { "${DC[@]}" ps -q "$1"; }
inicio_contenedor() { docker inspect -f '{{.State.StartedAt}} reinicios={{.RestartCount}}' "$(contenedor "$1")"; }
# navegador <archivo> <ruta>: DOM que ve Chrome tras cargar la página (sin Chrome, vacío)
navegador() {
  [ -n "$CHROME" ] || return 1
  "$CHROME" --headless=new --disable-gpu --no-sandbox --virtual-time-budget=12000 \
    --dump-dom "$FRONTEND$2" > "$SALIDA/$1" 2> /dev/null
}

{
  echo "Ejecución de escenarios · célula A · $(ahora)"
  for repo in "$INTEG" "$RAIZ/servicio-catalogo" "$RAIZ/marketplace-frontend"; do
    echo "Revisión de $(basename "$repo"): $(git -C "$repo" rev-parse HEAD 2>/dev/null || echo desconocida)"
  done
  docker version --format 'Docker {{.Server.Version}}'
  docker compose version
  echo "Chrome: ${CHROME:-no disponible} · Go: $(go version 2>/dev/null || echo no) · Node: $(node --version 2>/dev/null || echo no)"
} > "$SALIDA/00-entorno.txt"

echo "== Arranque con Compose (postgres, servicio-catalogo, frontend)"
if ! "${DC[@]}" up -d --build --wait --wait-timeout 300 postgres servicio-catalogo frontend > "$SALIDA/01-arranque.txt" 2>&1; then
  cat "$SALIDA/01-arranque.txt"
  registrar 0 "Arranque" "Tres servicios sanos" "Compose no levantó los servicios" "no cumple"
  exit 1
fi
"${DC[@]}" ps >> "$SALIDA/01-arranque.txt"
docker image inspect -f '{{.RepoTags}} {{.Id}}' servicio-catalogo:local marketplace-frontend:local >> "$SALIDA/01-arranque.txt"

# 1. Catálogo de 120 productos
read -r cod seg < <(pedir 02-catalogo-120.txt "$CATALOGO/api/v1/productos")
resumen=$("$PY" - "$TRABAJO/cuerpo" <<'PY'
import json, sys
datos = json.load(open(sys.argv[1]))
ids = [p["id"] for p in datos]
esperado = [f"p-{i:03d}" for i in range(1, 121)]
p1 = next((p for p in datos if p["id"] == "p-001"), {})
print(f"{len(ids)} productos; orden p-001..p-120: {'sí' if ids == esperado else 'no'}; p-001 = {p1.get('precio')} {p1.get('moneda')}")
PY
)
[ "$cod" = 200 ] && [[ $resumen == "120 productos; orden p-001..p-120: sí; p-001 = 9990 CLP" ]] && r=cumple || r="no cumple"
registrar 1 "Catálogo de 120 productos" "200, p-001..p-120 ordenados por id" "$cod en ${seg} s; $resumen" "$r"

# 2. Id inexistente
read -r cod seg < <(pedir 03-id-inexistente.txt "$CATALOGO/api/v1/productos/p-999")
codigo=$(campo codigo); cid=$(campo correlationId)
[ "$cod" = 404 ] && [ "$codigo" = NO_ENCONTRADO ] && [ -n "$cid" ] && r=cumple || r="no cumple"
registrar 2 "Id inexistente" "404 NO_ENCONTRADO con correlationId" "$cod $codigo, correlationId=$cid" "$r"

# 3. Id inválido
read -r cod seg < <(pedir 04-id-invalido.txt "$CATALOGO/api/v1/productos/@@")
codigo=$(campo codigo)
[ "$cod" = 400 ] && [ "$codigo" = ID_INVALIDO ] && r=cumple || r="no cumple"
registrar 3 "Id inválido" "400 ID_INVALIDO" "$cod $codigo" "$r"

# 4. Correlación de punta a punta y saneamiento
CID=escenario-a-correlacion-001
read -r cod seg < <(pedir 05-correlacion.txt "$CATALOGO/api/v1/productos/p-999" -H "X-Correlation-ID: $CID")
en_cabecera=$(cabecera X-Correlation-ID); en_cuerpo=$(campo correlationId)
sleep 1
en_log=$("${DC[@]}" logs --no-color servicio-catalogo 2>&1 | grep -c "$CID" || true)
MALO='<script>alert(1)</script>'
read -r cod2 seg < <(pedir 05-correlacion.txt "$CATALOGO/api/v1/productos/p-999" -H "X-Correlation-ID: $MALO")
saneado=$(cabecera X-Correlation-ID)
sleep 1
malo_en_log=$("${DC[@]}" logs --no-color servicio-catalogo 2>&1 | grep -c '<script>' || true)
echo "Registros con $CID: $en_log · registros con <script>: $malo_en_log" >> "$SALIDA/05-correlacion.txt"
"${DC[@]}" logs --no-color servicio-catalogo 2>&1 | grep -E "$CID|$saneado" >> "$SALIDA/05-correlacion.txt"
[ "$en_cabecera" = "$CID" ] && [ "$en_cuerpo" = "$CID" ] && [ "$en_log" -ge 1 ] \
  && [[ $saneado =~ ^[0-9a-f-]{36}$ ]] && [ "$malo_en_log" = 0 ] && r=cumple || r="no cumple"
registrar 4 "Correlación" "Mismo id en respuesta, error y log; valor malicioso saneado" \
  "id propio: cabecera=$en_cabecera, cuerpo=$en_cuerpo, líneas de log=$en_log; '$MALO' -> $saneado, líneas de log con <script>=$malo_en_log" "$r"

# 5. Recarga de ruta profunda
read -r cod seg < <(pedir 06-ruta-profunda.txt "$FRONTEND/seguimiento/x")
cp "$TRABAJO/cuerpo" "$TRABAJO/profunda.html"
pedir 06-ruta-profunda.txt "$FRONTEND/" > /dev/null
[ "$cod" = 200 ] && cmp -s "$TRABAJO/profunda.html" "$TRABAJO/cuerpo" && igual=sí || igual=no
[ "$igual" = sí ] && r=cumple || r="no cumple"
registrar 5 "Recarga de ruta profunda" "200 con index.html" "$cod; cuerpo idéntico a /: $igual" "$r"

# 6. URL configurable sin reconstruir
imagen_antes=$(docker inspect -f '{{.Image}}' "$(contenedor frontend)")
arranque_antes=$(inicio_contenedor frontend)
pedir 07-config.txt "$FRONTEND/config.json" > /dev/null
antes=$(campo catalogo)
"$PY" - "$TRABAJO/config/config.json" <<'PY'
import json, sys
ruta = sys.argv[1]
datos = json.load(open(ruta))
datos["catalogo"] = "http://127.0.0.1:8081"
open(ruta, "w").write(json.dumps(datos, indent=2) + "\n")
PY
pedir 07-config.txt "$FRONTEND/config.json" > /dev/null
despues=$(campo catalogo)
imagen_despues=$(docker inspect -f '{{.Image}}' "$(contenedor frontend)")
arranque_despues=$(inicio_contenedor frontend)
cp "$INTEG/frontend/config.json" "$TRABAJO/config/config.json"
echo "Imagen: $imagen_antes -> $imagen_despues · contenedor: $arranque_antes -> $arranque_despues" >> "$SALIDA/07-config.txt"
[ "$antes" != "$despues" ] && [ "$despues" = "http://127.0.0.1:8081" ] && [ "$imagen_antes" = "$imagen_despues" ] \
  && [ "$arranque_antes" = "$arranque_despues" ] && r=cumple || r="no cumple"
registrar 6 "URL configurable" "Nueva URL sin reconstruir la imagen" \
  "catalogo: $antes -> $despues; misma imagen y mismo arranque del contenedor: $([ "$r" = cumple ] && echo sí || echo no)" "$r"

# 7. Precio copiado (consumidor simulado de B)
if command -v go > /dev/null; then
  (cd "$RAIZ/servicio-catalogo" && PGHOST=127.0.0.1 PGPORT=55432 PGUSER=curso PGPASSWORD=$CLAVE \
    PGDATABASE=postgres PGSSLMODE=disable go run ./herramientas/simular-pedido-b -catalogo "$CATALOGO") \
    > "$SALIDA/08-precio-copiado.txt" 2>&1
  fin=$?
  ok=$(grep -c '^\[OK \]' "$SALIDA/08-precio-copiado.txt"); err=$(grep -c '^\[ERR\]' "$SALIDA/08-precio-copiado.txt")
  [ "$fin" = 0 ] && r=cumple || r="no cumple"
  registrar 7 "Precio copiado" "El pedido conserva 9990 tras el cambio de precio" \
    "simular-pedido-b: $ok comprobaciones OK, $err con error; $(grep -m1 '4\. ' "$SALIDA/08-precio-copiado.txt" | cut -c7-)" "$r"
else
  registrar 7 "Precio copiado" "El pedido conserva 9990 tras el cambio de precio" "No ejecutado: falta Go en este equipo" "no ejecutado"
fi

# 8. Base caída y recuperación sin reinicio manual
catalogo_antes=$(inicio_contenedor servicio-catalogo)
"${DC[@]}" stop postgres > /dev/null 2>&1
echo "# $(ahora) postgres detenido" >> "$SALIDA/09-base-caida.txt"
read -r cod_ready seg_ready < <(pedir 09-base-caida.txt "$CATALOGO/ready")
read -r cod_api seg_api < <(pedir 09-base-caida.txt "$CATALOGO/api/v1/productos/p-001")
codigo=$(campo codigo)
"${DC[@]}" start postgres > /dev/null 2>&1
echo "# $(ahora) postgres iniciado" >> "$SALIDA/09-base-caida.txt"
recuperacion=$(esperar_ready 60)
read -r cod_vuelta seg < <(pedir 09-base-caida.txt "$CATALOGO/api/v1/productos/p-001")
catalogo_despues=$(inicio_contenedor servicio-catalogo)
echo "servicio-catalogo: $catalogo_antes -> $catalogo_despues" >> "$SALIDA/09-base-caida.txt"
[ "$cod_ready" = 503 ] && [ "$cod_api" = 503 ] && [ "$codigo" = CATALOGO_NO_DISPONIBLE ] && [ "$cod_vuelta" = 200 ] \
  && [ "$catalogo_antes" = "$catalogo_despues" ] && r=cumple || r="no cumple"
registrar 8 "Base caída" "/ready 503; API 503 CATALOGO_NO_DISPONIBLE en unos 2 s; recuperación al volver la base" \
  "/ready $cod_ready en ${seg_ready} s; API $cod_api $codigo en ${seg_api} s; /ready 200 a los ${recuperacion} s de iniciar postgres; API $cod_vuelta; catálogo sin reinicio: $([ "$catalogo_antes" = "$catalogo_despues" ] && echo sí || echo no)" "$r"

# 9. Base lenta (latencia extra de 2500 ms)
CATALOGO_LATENCIA_EXTRA=2500ms "${DC[@]}" up -d --wait servicio-catalogo > "$SALIDA/10-base-lenta.txt" 2>&1
read -r cod seg < <(pedir 10-base-lenta.txt "$CATALOGO/api/v1/productos/p-001")
codigo=$(campo codigo)
if navegador 10-base-lenta-navegador.html /producto/p-001; then
  vista=$(grep -c 'Servicio no disponible' "$SALIDA/10-base-lenta-navegador.html")
else
  vista="sin Chrome"
fi
if command -v node > /dev/null; then
  (cd "$RAIZ/marketplace-frontend" && node herramientas/medir-no-disponible.mjs "$CATALOGO") > "$SALIDA/10-base-lenta-cliente.txt" 2>&1
  cliente=$(grep 'base caída' "$SALIDA/10-base-lenta-cliente.txt" | sed 's/.*estado=/estado=/;s/  */ /g')
else
  cliente="sin Node"
fi
menor=$(awk -v s="$seg" 'BEGIN {print (s < 2.9) ? "sí" : "no"}')
[ "$cod" = 503 ] && [ "$codigo" = CATALOGO_NO_DISPONIBLE ] && [ "$menor" = sí ] && [ "$vista" != 0 ] && r=cumple || r="no cumple"
registrar 9 "Base lenta" "503 en menos de 2,9 s; el frontend muestra «no disponible»" \
  "$cod $codigo en ${seg} s (< 2,9 s: $menor); navegador con «Servicio no disponible»: $vista; cliente común: $cliente" "$r"
"${DC[@]}" up -d --wait servicio-catalogo >> "$SALIDA/10-base-lenta.txt" 2>&1

# 10. Catálogo caído: el frontend no inventa y las ranuras B–E siguen
navegador 11-catalogo-arriba-navegador.html /producto/p-001
"${DC[@]}" stop servicio-catalogo > /dev/null 2>&1
echo "# $(ahora) servicio-catalogo detenido" > "$SALIDA/11-catalogo-caido.txt"
if navegador 11-catalogo-caido-navegador.html /producto/p-001; then
  navegador 11-catalogo-caido-seguimiento.html /seguimiento/3f2b8c1e-5a4d-4c6b-9e7f-1a2b3c4d5e6f  # con formato de pedido: el seguimiento rechaza otros códigos
  no_disp=$(grep -c 'Servicio no disponible' "$SALIDA/11-catalogo-caido-navegador.html")
  precio=$(grep -c '9990\|9\.990' "$SALIDA/11-catalogo-caido-navegador.html")
  ranuras=$(cat "$SALIDA"/11-catalogo-caido-*.html | grep -o 'pendiente de implementar por la célula [BCDE]' | sort -u | awk '{print $NF}' | tr -d '\n')
  arriba=$(grep -c 'Botella deportiva' "$SALIDA/11-catalogo-arriba-navegador.html")
  [ "$arriba" -ge 1 ] && [ "$no_disp" -ge 1 ] && [ "$precio" = 0 ] && [ "$ranuras" = BDE ] && r=cumple || r="no cumple"
  obtenido="con el catálogo arriba se ve «Botella deportiva»: $([ "$arriba" -ge 1 ] && echo sí || echo no); caído: «Servicio no disponible» visible, precio mostrado: $([ "$precio" = 0 ] && echo no || echo sí); ranuras visibles: $ranuras"
else
  r="no ejecutado"; obtenido="No ejecutado: falta Chrome o Chromium en este equipo"
fi
if command -v go > /dev/null; then
  (cd "$RAIZ/servicio-catalogo" && go run ./herramientas/simular-pedido-b -catalogo "$CATALOGO" -solo-falla) >> "$SALIDA/11-catalogo-caido.txt" 2>&1
  obtenido="$obtenido; B simulado: $(grep -m1 'catálogo no disponible' "$SALIDA/11-catalogo-caido.txt" | cut -c7- | cut -c1-90)"
fi
registrar 10 "Catálogo caído" "El frontend muestra «no disponible»; las ranuras B–E no se rompen" "$obtenido" "$r"
"${DC[@]}" start servicio-catalogo > /dev/null 2>&1

registrar 11 "Pruebas comunes del enunciado que tocan a A" "A entrega el precio o 503; nunca un precio inventado" \
  "No ejecutado: servicio-pedidos (B) está en una rama sin fusionar y servicio-inventario (C) no tiene código en la org; el lado de A está en las filas 7 a 9" "no ejecutado"

echo "Fin: $(ahora)" >> "$SALIDA/00-entorno.txt"
echo
echo "Resultados en $SALIDA/resultados.tsv"
! grep -q $'\tno cumple$' "$SALIDA/resultados.tsv"
