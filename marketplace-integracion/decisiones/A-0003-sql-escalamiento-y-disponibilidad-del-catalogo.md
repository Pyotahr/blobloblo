# Decisión A-0003 · Catálogo en SQL, escalamiento horizontal sin estado y disponibilidad

**Célula:** A · **Fecha:** 13-dic-2026 · **Estado:** propuesta para el Hito 2

Contexto y problema:
El catálogo publica 120 productos con su precio vigente. Lo leen el frontend (listado y detalle) y la célula B, que copia el precio al crear un pedido y espera como máximo 3,5 s. El enunciado pide justificar el modelo de datos (SQL o NoSQL), comparar escalamiento vertical y horizontal, identificar el cuello de botella, el estado compartido y una métrica para escalar, y señalar los puntos únicos de fallo con su redundancia y sus límites. Los acuerdos v4 asignan el uso de NoSQL a Notificaciones (E).

Alternativas:
1. **Datos:** PostgreSQL en Supabase, esquema `catalogo` (elegida), o un documento por producto en una base NoSQL. La segunda se descarta: el producto tiene una estructura fija (`id`, `nombre`, `precio`, `moneda`), las reglas de validez caben en restricciones `CHECK` (`precio >= 1`, `moneda = 'CLP'`, formato del id) y el sistema ya tiene su uso de NoSQL en E. Una segunda base solo para A agrega un servicio que operar sin resolver ningún problema del catálogo.
2. **Escalamiento:** vertical (más CPU y memoria para una instancia) u horizontal (más réplicas del contenedor). Se elige el horizontal, porque el servicio no guarda estado: cada solicitud lee la base y no hay sesión ni caché local. El vertical no ayuda, porque una instancia pasa la mayor parte del tiempo esperando a la base.
3. **Caché:** caché corta en el servicio o en el frontend, o ninguna. Por ahora ninguna (`Cache-Control: no-store`): B nunca debe recibir un precio viejo, y la latencia medida no lo justifica.

Elección y fundamento:
- **SQL** en el esquema `catalogo` de Supabase, con migraciones incrustadas, idempotentes y protegidas por advisory lock, para que varias réplicas puedan arrancar a la vez sin aplicarlas dos veces.
- **Cuello de botella:** las conexiones a Supabase, que comparten límite las cinco células. Por eso cada instancia usa un pool fijo de 4 conexiones (`MaxConns = 4`); con 2 réplicas, A ocupa 8.
- **Estado compartido:** solo la tabla `catalogo.productos`. Agregar réplicas no crea duplicados, porque el catálogo solo responde lecturas (`GET`) y un reintento no cambia nada.
- **Efecto sobre los consumidores:** el plazo del núcleo es 2 s y el del servidor 3 s, ambos por debajo de los 3,5 s de B y de los 5 s del frontend. Si la base está caída o lenta, A responde 503 `CATALOGO_NO_DISPONIBLE` antes de que el consumidor corte, y nunca entrega un precio inventado.
- **Métrica para escalar:** p95 de `GET /api/v1/productos/{id}` sostenido sobre 500 ms durante 5 minutos, siempre que la base no esté saturada. Si lo que sube son las conexiones en uso de Supabase y no la CPU de A, agregar réplicas empeora el problema y lo que corresponde es la caché corta de la alternativa 3.

Consecuencias y células afectadas:
- **B:** copia el precio en el pedido y no vuelve a consultar a A. Un cambio de precio no altera los pedidos ya creados.
- **C:** p-004 a p-120 existen en el catálogo, pero C solo tiene stock para p-001 a p-003. En la demo integrada aparecen como «no disponible» hasta que C los registre.
- **Todas las células:** comparten el límite de conexiones de Supabase. A declara su consumo máximo (4 por réplica).
- **Puntos únicos de fallo:** (1) Supabase: si cae, el catálogo responde 503 y `/ready` también, y se recupera solo al volver la base; no hay réplica de lectura propia, y ese es el límite. (2) La única instancia de `servicio-catalogo` y la única de `frontend` en Compose: `restart: unless-stopped` las vuelve a levantar si el proceso termina, pero eso no es alta disponibilidad. Con dos réplicas detrás de un balanceador desaparece este punto único; no está implementado.

Evidencia y condición para revisar la decisión:
- Matriz del Hito 2, run [49097996040](https://github.com/Pyotahr/blobloblo/actions/runs/49097996040): con la base detenida, `/ready` y la API responden 503 en menos de 0,02 s y vuelven a 200 a los 0,29 s de iniciar PostgreSQL, sin reiniciar el catálogo. Con 2500 ms de latencia extra, la API responde 503 en 2,003 s ([matriz.md](../evidencias/hito-2/celula-a/matriz.md)).
- Latencia medida contra PostgreSQL local, sin Docker, el 12-dic-2026: p95 de 0,5 ms con 1 cliente y de 2 ms con 10 clientes concurrentes ([fase3-latencia-p95.txt](../evidencias/celula-a/fase3-latencia-p95.txt)). Contra Supabase: no ejecutado, porque falta la credencial.
- Dos réplicas, balanceador y caché: no ejecutado; es una propuesta.
- Se revisa la decisión si el p95 contra Supabase supera 500 ms, si Supabase rechaza conexiones por límite, o si el catálogo pasa a tener escrituras frecuentes (por ejemplo, búsqueda o stock propio).
