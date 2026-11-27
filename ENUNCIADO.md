# Trabajo grupal · Marketplace interconectado

**Arquitectura de Software · UTEM · Profesor Diego Hernández**  
**Versión:** propuesta docente 1.9 · 26 de noviembre de 2026.  
**Participantes:** 17 estudiantes; cinco células: A, C y D de tres integrantes; B y E de cuatro.  
**Evaluación:** sistema interconectado, 35% de la nota del curso. Dos hitos internos: 50% y 50%. No constituye una cuarta evaluación ni reemplaza la interrogación individual.

**Confirmado por el profesor:** backends en **Go**, frontend en **React** y persistencia SQL provista en **PostgreSQL administrado por Supabase**, con los parámetros de conexión de la sección 3. Se mantiene un frontend único con tres pantallas principales (catálogo, compra y seguimiento), despliegue común con Docker Compose en un único ambiente PROD académico y URL pública opcional. No se exige ambiente QA separado ni BFF; el frontend consulta las APIs de las células. Presentaciones el 8 y 15 de diciembre de 2026, con 50% del proyecto en cada hito. Contenidos trabajados: microservicios, saga, mensajería, colas, circuit breaker, arquitectura hexagonal, bases de datos SQL y NoSQL, concurrencia, alta disponibilidad, escalamiento vertical y horizontal, GitHub, despliegues y ambientes QA/PROD. La entrega se realiza mediante los repositorios de GitHub enlazados en este documento. Hora de cierre y conversión de puntaje a nota: pendientes. Diagramas y formatos documentales son medios de evidencia; no se exige dominar una notación no enseñada.

### Decisiones vigentes para este trabajo

| Aspecto | Acuerdo actual |
|---|---|
| Equipos | Cinco células: A, C y D de 3 estudiantes; B y E de 4. Total: 17. |
| Backend y frontend | Cinco capacidades backend en Go y una aplicación React con catálogo, compra y seguimiento. Sin BFF ni microfrontends. |
| Repositorios | Un repositorio de servicio por célula, uno de frontend y uno de integración; enlaces y responsables en la sección 3. |
| Ejecución | Un ambiente PROD académico; Docker Compose ejecuta las aplicaciones y la mensajería y documenta la conexión a PostgreSQL externo. URL pública opcional. |
| Datos | PostgreSQL en Supabase para el componente SQL. El uso justificado de NoSQL acordado en el alcance se mantiene; motor y capacidad se cierran en el primer hito. |
| Controles | Secretos y dependencias, lint/pruebas, SAST con Semgrep CE, build y scan de imágenes propias y DAST con ZAP Baseline donde hay aplicación HTTP. En integración: configuración, scripts y referencias a imágenes externas. Sin Sonar ni cuentas de análisis obligatorias. |
| Evaluación | Proyecto: 35% del curso. Hitos del 8 y 15 de diciembre de 2026: 50% cada uno. No se agrega otra nota. |

## 1. Enunciado para estudiantes

La empresa ficticia **Mercado Común** necesita coordinar compras de productos ofrecidos por distintos vendedores. Durante una campaña, muchos clientes intentan comprar el mismo stock. Además, el medio de pago y el sistema de despacho pueden responder lentamente o estar temporalmente caídos.

Como curso construirán **un único sistema integrado**, repartido entre células que ofrecen y consumen contratos. Una compra debe poder terminar correctamente o deshacerse de forma controlada, sin vender unidades inexistentes ni cobrar dos veces por reintentar una operación.

El escenario representa problemas de un marketplace de gran escala. El prototipo tendrá datos y carga pequeños: no se exige construir una plataforma comercial completa ni demostrar capacidad para millones de usuarios. La arquitectura debe explicar cómo enfrenta concurrencia, fallos parciales y coordinación entre servicios.

Cada célula implementa una capacidad de negocio con datos bajo su responsabilidad. No creen un microservicio por tabla o entidad. Ninguna célula debe leer o modificar directamente la base de datos de otra: los intercambios ocurren mediante contratos.

### Flujo mínimo común

1. El cliente consulta productos e inicia una compra de un producto y una cantidad.
2. Pedidos registra la compra y coordina su avance.
3. Inventario reserva unidades sin permitir stock negativo.
4. Pagos solicita un cobro a un proveedor simulado.
5. Si la reserva y el pago resultan exitosos, se confirma la compra y se solicita despacho.
6. Si se rechaza el pago o falla definitivamente la confirmación, se ejecutan las compensaciones que correspondan: liberar la reserva y, si ya hubo cobro, solicitar su reversa.
7. El cliente puede consultar el estado y recibir una notificación derivada de un evento.

**Límite del prototipo:** un producto por pedido; una moneda; pago inmediato simulado; sin datos bancarios reales; sin autenticación productiva, carrito avanzado, devoluciones comerciales, cálculo tributario ni diseño visual avanzado. Se exige un frontend web único y mínimo para recorrer el flujo; las colecciones de solicitudes y la consola complementan la evidencia técnica. Un despacho fallido después de confirmar la compra queda pendiente de reintento o atención: no debe provocar silenciosamente otro cobro ni cancelar una compra ya confirmada.

## 2. Células y criterios de aceptación

Los nombres de operaciones y eventos de esta propuesta expresan significado; el curso acuerda sus nombres definitivos, formato y transporte en el primer hito. Cada célula identifica los contratos de los que es proveedora, consumidora o ambas. Recibir una llamada no significa consumir una API ajena: no deben inventar dependencias para cumplir una cantidad de contratos. Cada célula participa en la revisión de al menos un contrato con otra célula.

### A · Catálogo, consulta y estructura del frontend — 3 estudiantes

**Responsabilidad:** publicar productos y precios, ofrecer la consulta del cliente y mantener la estructura común del frontend (inicio, navegación y configuración de conexión). Cada célula desarrolla e integra su propia sección, según el reparto siguiente. El frontend consulta directamente los servicios de B, C, D y E mediante los aportes de cada célula; el backend de Catálogo no agrega las respuestas de esos servicios. No controla stock ni decide el resultado del pago.

**Ofrece:** consulta de productos con identificador, descripción, precio y moneda, consumida por B y el frontend. Su aporte al frontend consulta el catálogo y utiliza la disponibilidad que integra C. La consulta del pedido corresponde a B; el seguimiento de despacho y avisos corresponde a E. No se implementa un BFF.

**Aceptación:**

- El frontend común permite navegar a las secciones integradas y configurar las URLs de las APIs del ambiente PROD académico sin incluir secretos.
- Hay al menos tres productos de prueba; un identificador inexistente produce un resultado documentado.
- El contrato de precio permite a B guardar el valor aceptado; cambiar el catálogo no modifica pedidos existentes. A verifica el intercambio con B, que mantiene esa copia en el pedido.
- La navegación integra la consulta de estado que aporta B; la ausencia de respuesta se muestra como estado no disponible, sin inferir que la compra fue confirmada o cancelada.
- Una dependencia indisponible devuelve una respuesta controlada dentro de un tiempo definido; no inventa un estado exitoso.

### B · Pedidos y coordinación de la saga — 4 estudiantes

**Responsabilidad:** mantener el estado del pedido y coordinar la **saga**, secuencia de transacciones locales con acciones compensatorias cuando el flujo no puede completarse. Se propone orquestación: Pedidos decide el siguiente paso y solicita acciones a las otras capacidades.

**Ofrece:** creación y consulta de pedido; eventos de compra confirmada o cancelada. **Consume:** precio de A, reserva de C y operaciones de D. Los eventos son consumidos por las funciones de despacho y notificaciones de E.

**Aceptación:**

- Publica estados y transiciones válidas, incluyendo compensación pendiente cuando corresponda.
- Completa el camino exitoso y el rechazo de pago con liberación de stock.
- Repetir una solicitud con la misma clave no crea dos pedidos.
- Un timeout de pago se trata como resultado incierto: consulta o reconcilia antes de decidir; no supone que no hubo cobro.
- Conserva evidencia del paso alcanzado y permite recuperar una compensación que falló sin duplicar efectos.

### C · Inventario y reservas — 3 estudiantes

**Responsabilidad:** administrar stock disponible, reservas, confirmación y liberación. **Ofrece:** consultar disponibilidad, reservar, confirmar y liberar reserva; B utiliza las operaciones de reserva y el frontend consulta disponibilidad. C implementa y revisa estos contratos como proveedor.

**Aceptación:**

- Con stock de una unidad y dos solicitudes concurrentes, como máximo una reserva se acepta.
- Una reserva aceptada reduce disponibilidad; su liberación devuelve las unidades una sola vez.
- Repetir reserva, confirmación o liberación con la misma identidad no duplica efectos.
- Una reserva ya confirmada no se libera como si estuviera pendiente; devuelve un resultado documentado.
- Se puede consultar el resultado para resolver una respuesta perdida. Para acotar el alcance no se exige expiración automática; si se implementa, debe coordinarse con la saga.

### D · Pagos y tolerancia a fallos — 3 estudiantes

**Responsabilidad:** registrar cobros y reversas utilizando un proveedor ficticio. **Ofrece:** cobrar, consultar resultado y revertir. B consume esas operaciones. D consume la respuesta del proveedor simulado, que implementa esta misma célula.

**Aceptación:**

- El proveedor permite activar éxito, rechazo, lentitud y caída.
- Repetir un cobro o reversa con la misma clave no repite el efecto monetario.
- Implementa un **circuit breaker**, mecanismo que interrumpe temporalmente llamadas a una dependencia que está fallando: evidencia estados cerrado, abierto y semiabierto y sus condiciones de transición.
- Configura timeout y reintentos acotados donde sean seguros; no reintenta rechazos comerciales como fallos técnicos.
- Si se perdió la respuesta de un cobro realizado, la consulta permite conocerlo. Una reversa fallida queda pendiente y puede recuperarse.

### E · Despacho y notificaciones — 4 estudiantes

La célula mantiene dos responsabilidades diferenciadas y sus contratos explícitos. Puede implementarlas como módulos o procesos separados, justificando su elección; pertenecer al mismo equipo no obliga a fusionar sus colas ni sus datos.

#### Despacho

**Responsabilidad:** generar una orden de despacho para una compra confirmada. **Ofrece:** consulta de despacho y evento de despacho creado o pendiente. **Consume:** evento de compra confirmada de B.

**Aceptación:**

- Consume mensajes desde una cola y genera como máximo un despacho por pedido.
- Un mensaje repetido no duplica la orden; registra su identificación.
- Un fallo transitorio permite un reintento acotado; un mensaje que no puede procesarse queda en una cola de errores o mecanismo equivalente inspeccionable.
- Si el consumidor se detiene, una compra confirmada queda pendiente y se procesa al reanudarlo, sin perder el mensaje ya aceptado por la infraestructura de mensajería.
- Una caída de despacho no bloquea la confirmación de nuevas compras.

#### Notificaciones

**Responsabilidad:** registrar notificaciones simuladas, sin correo ni SMS reales. **Ofrece:** consulta de notificaciones por pedido. **Consume:** eventos de compra confirmada/cancelada y despacho creado/pendiente.

**Aceptación:**

- Usa una suscripción o cola propia; no compite con Despacho por el mismo ejemplar de un evento que ambos necesitan.
- Registra tipo de aviso, pedido y momento de procesamiento.
- Un evento repetido no genera dos avisos del mismo tipo para el mismo hecho.
- Un mensaje inválido se identifica y aísla sin detener permanentemente el consumo de mensajes válidos.

**Distribución del esfuerzo:** B cuenta con cuatro integrantes por la coordinación de la saga y sus compensaciones; E cuenta con cuatro por combinar despacho y notificaciones. A, C y D tienen tres integrantes cada una. Todos colaboran en integración; ninguna célula se convierte en soporte general de las demás. La rúbrica se aplica una vez por célula; E presenta evidencia de ambas responsabilidades y de sus consumidores independientes.

### Frontend único con aportes de todas las células

El curso entrega **una aplicación web integrada**, organizada en secciones. No se exigen microfrontends: no habrá compilaciones y despliegues independientes por pantalla. El frontend consume APIs; no accede directamente a bases de datos ni al broker de mensajes.

| Célula | Sección que desarrolla e integra |
|---|---|
| A | Estructura y navegación comunes, listado de productos y entrada a la consulta de compra. |
| B | Formulario mínimo para crear una compra y vista de su estado, incluyendo cancelación o compensación pendiente. |
| C | Disponibilidad de stock para catálogo/compra; reservas y concurrencia se demuestran con pruebas o herramientas de API, sin pantalla adicional obligatoria. |
| D | Resultado del pago en compra/seguimiento; reversas y fallos se demuestran mediante pruebas o herramientas de API. Controles visuales opcionales solo en modo docente controlado. |
| E | Vista de seguimiento de despacho y avisos asociados al pedido. |

El alcance visual obligatorio se limita a **tres pantallas principales: catálogo, compra y seguimiento**. A aporta catálogo y navegación; B aporta creación y estado del pedido; C aporta los datos de disponibilidad; D aporta el resultado del pago; E aporta despacho y notificaciones en seguimiento. No se exigen cinco pantallas ni un panel administrativo. Las vistas de stock/reservas y controles de simulación de fallos indicados en la tabla son apoyos técnicos opcionales: pueden demostrarse mediante pruebas, consola o herramientas de API.

Cada célula entrega carga, éxito, vacío y error de su aporte al frontend cuando correspondan, y documenta sus variables de conexión. A integra la navegación, pero no programa las pantallas de los demás. El frontend común utiliza React y los servicios utilizan Go; el curso valida la integración en el primer hito. No se evalúan animaciones, identidad gráfica ni funcionalidades comerciales adicionales.

**Aceptación común:** desde la aplicación se puede seleccionar un producto, iniciar la compra y consultar su resultado y seguimiento sin editar código ni usar herramientas de desarrollo. Las pantallas técnicas pueden quedar en una sección docente. Los controles de inyección de fallos no quedan abiertos en el ambiente final.

## 3. Acuerdos técnicos comunes

- **Contratos:** identifiquen proveedor y consumidores, versión, operación o evento, campos y significado, obligatoriedad, ejemplos, errores y comportamiento frente a duplicados, demora y falta de respuesta. En eventos distingan quién publica, quién recibe y cuándo se considera procesado. Definan identificador de mensaje, pedido y correlación para seguir una compra.
- **Validación:** cada proveedor revisa con sus consumidores al menos un ejemplo válido y uno inválido. Usen un formato verificable apropiado: por ejemplo OpenAPI para HTTP y esquema JSON acompañado de documentación para mensajes. No se exige AsyncAPI si no fue trabajado.
- **Cambios:** registren quién acepta un cambio incompatible, cómo se avisa y cómo se mantiene o migra la versión anterior. Un contrato publicado unilateralmente no cuenta como acordado.
- **Mensajería:** definan la distribución de eventos y las colas de cada consumidor. Asuman que un mensaje puede entregarse más de una vez. La **idempotencia** significa que repetir una misma operación no repite su efecto de negocio. No prometan entrega «exactamente una vez» sin demostrar qué garantiza cada parte.
- **Consistencia:** documenten cómo evitan que un cambio confirmado en datos quede sin su mensaje correspondiente. Pueden justificar una estrategia enseñada o acotar y demostrar la recuperación de esa ventana de fallo; no se exige un patrón adicional no visto en clases.
- **Tecnología confirmada:** frontend único en React y cinco backends en Go, a solicitud del profesor. Se utilizan herramientas open source; cada célula decide las bibliotecas y el diseño de persistencia dentro de la base SQL provista y del componente NoSQL acordado y cumple los contratos comunes. Un SaaS gratuito no equivale a software open source. No se exige una marca cloud ni alojamiento pagado.
- **Ejecución:** entreguen un ambiente común reproducible; se acepta despliegue compartido o ejecución local integrada con instrucciones y configuración. No se exige alta disponibilidad real. Usen datos ficticios y mantengan secretos fuera del repositorio.
- **Evidencia:** logs correlacionados, estados persistidos y resultados de pruebas deben permitir seguir la compra. No se evalúa por número de commits ni por volumen de código.
- **IA:** se permite como apoyo. Cada célula documenta una hipótesis propia, qué verificó, evidencia y adaptación. Si utilizó IA, señala su aporte. Los integrantes deben comprender y explicar la solución.

### Aplicación de los demás contenidos enseñados

- **Arquitectura hexagonal:** cada célula separa reglas de negocio de entradas y salidas mediante puertos (interfaces que necesita u ofrece el núcleo) y adaptadores (implementaciones para HTTP, mensajería, persistencia o proveedor externo). Entrega un esquema y muestra un caso donde puede probar la regla sin depender de la infraestructura. El lenguaje backend es Go; no se exige programación orientada a objetos ni una biblioteca específica para estructurar los puertos y adaptadores.
- **SQL y NoSQL:** PostgreSQL administrado en Supabase es el recurso SQL provisto. Cada célula justifica qué datos mantiene allí y cómo los organiza según transacciones, consultas y consistencia. El sistema común debe contener al menos un uso justificado de SQL y uno de NoSQL, acordados en el primer hito; no se pide duplicar cada servicio en ambos modelos. Inventario y pagos son candidatos para SQL; catálogo o notificaciones pueden explorar NoSQL. Son propuestas, no asignaciones obligatorias. Se evalúa el ajuste al problema, no la cantidad de motores.
- **Concurrencia:** además de la última unidad de stock, expliquen cómo protegen operaciones repetidas y cambios simultáneos. Identifiquen la garantía de la base de datos o mecanismo utilizado y demuéstrenla con una prueba.
- **Escalamiento:** cada célula compara aumentar recursos de una instancia (vertical) con agregar instancias (horizontal). Identifica su cuello de botella, estado compartido y efecto sobre consumidores, duplicados y base de datos. Propone una métrica que permitiría decidir cuándo escalar. No se exige una prueba de carga masiva.
- **Alta disponibilidad:** el diagrama identifica puntos únicos de fallo y propone redundancia, recuperación y sus límites. Distingan una propuesta de una garantía demostrada: reiniciar un contenedor no prueba alta disponibilidad. No se exige un clúster productivo real.
- **GitHub y despliegues:** la base incorpora etapas de seguridad, lint/pruebas, SAST con Semgrep CE, build Docker, scan de imagen y DAST con OWASP ZAP según corresponda al repositorio. Cada célula mantiene sus controles y aporta pruebas de negocio/contrato; las herramientas de análisis son gratuitas y no requieren una cuenta ni token de análisis. SAST revisa el código sin ejecutarlo; DAST prueba la aplicación ejecutándose. En integración se valida Compose y se analizan imágenes externas, sin inventar un DAST para un repositorio sin aplicación HTTP. No se agrega una nota por herramienta. Cada célula aporta cambios revisables y un flujo automatizado de comprobación. El curso documenta cómo desplegar una versión identificada y volver a una versión anterior.
- **Ambiente único:** se exige solo PROD académico, ejecutado con Docker Compose y datos ficticios. Las pruebas se realizan durante el desarrollo y en GitHub Actions; no se exige un despliegue QA separado ni promoción entre ambientes. Registren la versión desplegada y el procedimiento de reversión. Nunca usen datos reales ni secretos en GitHub.

**Aceptación transversal por célula:** evidencia separación hexagonal, decisión de persistencia, análisis de escalamiento/disponibilidad y participación en el despliegue. No basta incluir definiciones: cada punto debe referirse a su capacidad y a una consecuencia observable.

### Conexión SQL provista por el profesor

El componente SQL del trabajo utiliza **PostgreSQL en Supabase**, un servicio administrado externo al computador donde se ejecuta Compose. Los siguientes datos fueron suministrados por el profesor; **no se incluye la contraseña**:

| Parámetro | Valor informado |
|---|---|
| Host | `db.htntvdlabjghikjbeuhh.supabase.co` |
| Puerto | `5432` |
| Base de datos | `postgres` |
| Usuario informado | `postgres` |
| Contraseña | Se entrega por un canal privado; se configura fuera del repositorio. |

Ejemplo de nombres de variables para un backend Go; la biblioteca elegida debe leerlas o recibir una cadena de conexión equivalente:

```dotenv
PGHOST=db.htntvdlabjghikjbeuhh.supabase.co
PGPORT=5432
PGDATABASE=postgres
PGUSER=postgres
# PGPASSWORD se configura privadamente; no se completa en este archivo.
```

**Configuración y comprobación:** cada servicio que use SQL recibe sus valores mediante variables de entorno o un archivo local excluido de Git. El frontend React solo consulta APIs: nunca recibe la contraseña, una cadena de conexión PostgreSQL ni credenciales en variables `VITE_`. Las pruebas automáticas no deben modificar los datos del PROD compartido; usen datos/recursos temporales aislados para sus comprobaciones.

Usen conexión cifrada TLS y validación del certificado; la configuración recomendada es `sslmode=verify-full` con el certificado de la base montado como archivo y su ruta indicada al driver. El profesor debe proporcionar o verificar esa configuración antes del uso compartido. Si la conexión directa no funciona desde la red de ejecución, revisen su compatibilidad IPv6 y soliciten al profesor la conexión de Session pooler obtenida del panel del proyecto; no inventen otro host ni desactiven TLS para resolverlo. [Supabase: conexión a PostgreSQL](https://supabase.com/docs/guides/database/connecting-to-postgres), [TLS y certificados](https://supabase.com/docs/guides/platform/ssl-enforcement).

**Responsabilidades y separación de datos:** compartir una base física no permite que un servicio consulte o modifique tablas de otra célula. Los intercambios de negocio siguen pasando por contratos. Cada célula mantiene sus migraciones (cambios versionados de estructura), datos ficticios y consultas bajo su responsabilidad.

Como convención inicial, se propone un esquema —espacio de nombres dentro de PostgreSQL— para cada capacidad que utilice SQL: `catalogo`, `pedidos`, `inventario`, `pagos` y `despacho_notificaciones`. No se obliga a usar SQL en una capacidad asignada al componente NoSQL. Los nombres y responsables se acuerdan en el primer hito. **La creación de esquemas y roles específicos aún no se ha realizado como parte de este documento.**

El usuario `postgres` es el acceso informado por el profesor, no evidencia de aislamiento de permisos. Se recomienda que el profesor habilite roles con acceso solo al esquema de cada servicio y distribuya las credenciales por privado. Mientras exista un usuario compartido, la separación de esquemas es una convención arquitectónica y no garantiza por sí sola que un equipo no pueda acceder a otros datos. La asignación de roles y permisos queda como preparación docente pendiente; los estudiantes no administran cuentas ni contraseñas de otras células.

**Estado de la base técnica:** los repositorios incluyen scaffolding y un PostgreSQL local de ejemplo en Compose. Agregar estos parámetros al enunciado no conecta automáticamente los servicios a Supabase. Para la entrega, adapten la configuración a la base SQL externa y representen esa dependencia en el diagrama; el PostgreSQL local puede conservarse para pruebas aisladas o como referencia, sin convertirlo en un segundo ambiente PROD ni exigir una segunda base SQL operativa. El acceso efectivo, TLS y permisos deben comprobarse antes de integrar: no se afirma que estén verificados en este documento.

### Repositorios e infraestructura común

La organización [utem-arquitectura-software-2026](https://github.com/utem-arquitectura-software-2026) y los siete repositorios siguientes **ya están creados y son privados**. Los repositorios ya contienen una base docente React para el frontend, Go para los cinco backends y Docker Compose para integración, además de los controles automáticos indicados. Esa base no implementa las capacidades de negocio ni acredita integración del marketplace. El profesor debe habilitar el acceso de los estudiantes antes de iniciar el trabajo.

| Repositorio | Responsable | Qué debe mantener |
|---|---|---|
| [servicio-catalogo](https://github.com/utem-arquitectura-software-2026/servicio-catalogo) | A · 3 integrantes | Backend de productos y precios, persistencia propia, pruebas y configuración de su servicio. No contiene el frontend completo ni un agregador de otros servicios. |
| [servicio-pedidos](https://github.com/utem-arquitectura-software-2026/servicio-pedidos) | B · 4 integrantes | Backend de pedidos, estados y coordinación de saga, compensaciones, pruebas y configuración propia. |
| [servicio-inventario](https://github.com/utem-arquitectura-software-2026/servicio-inventario) | C · 3 integrantes | Backend de disponibilidad, stock y reservas, garantías de concurrencia, pruebas y configuración propia. |
| [servicio-pagos](https://github.com/utem-arquitectura-software-2026/servicio-pagos) | D · 3 integrantes | Backend de pagos/reversas, proveedor ficticio, circuit breaker, simulación de fallos y pruebas. |
| [servicio-despacho-notificaciones](https://github.com/utem-arquitectura-software-2026/servicio-despacho-notificaciones) | E · 4 integrantes | Despacho y notificaciones con responsabilidades y consumidores diferenciados, pruebas de mensajería y configuración propia. Un repositorio no obliga a un solo proceso. |
| [marketplace-frontend](https://github.com/utem-arquitectura-software-2026/marketplace-frontend) | Todas; A coordina estructura y navegación | Una aplicación web y un despliegue. Cada célula mantiene su aporte a catálogo, compra o seguimiento, sus llamadas a APIs y sus estados de error. |
| [marketplace-integracion](https://github.com/utem-arquitectura-software-2026/marketplace-integracion) | Todas; profesor administra | README común de entrega, `compose.yaml`, contratos oficiales, arquitectura común, versiones, datos de prueba y evidencias integradas. No es un BFF ni otro servicio de negocio. |

#### Qué aporta cada célula a los repositorios compartidos

| Célula | En `marketplace-frontend` | En `marketplace-integracion` |
|---|---|---|
| A | Estructura, navegación, catálogo y configuración común de URLs. Revisa la integración visual; no desarrolla los aportes de las demás células. | Incorpora Catálogo y el frontend a Compose, documenta sus conexiones y aporta contratos de productos/precios y prueba de navegación/consulta. |
| B | Creación de compra y consulta de sus estados. | Incorpora Pedidos a Compose, documenta dependencias, estados y secuencias de saga; aporta contratos de pedidos/eventos y evidencia de compra y compensación junto a C y D. |
| C | Disponibilidad en catálogo/compra y tratamiento de falta de stock. | Incorpora Inventario y su persistencia a Compose; aporta contratos de disponibilidad/reserva y evidencias de concurrencia, confirmación y liberación. |
| D | Resultado del pago y reversa dentro de compra/seguimiento, con detalle técnico opcional fuera del flujo del cliente. | Incorpora Pagos y proveedor ficticio a Compose; aporta contratos de cobro/consulta/reversa y evidencia de duplicados, resultado incierto y circuito. |
| E | Seguimiento del despacho y notificaciones del pedido. | Incorpora sus procesos a Compose; configura sus colas/suscripciones en la base común, aporta contratos de despacho/avisos y evidencia de consumo, duplicados y recuperación. |

#### Base docente y mantenimiento compartido

El profesor entrega la base inicial de Compose, instrucciones de arranque, plantillas de contratos y configuración sin secretos. El profesor informa la conexión PostgreSQL en Supabase y prepara los accesos; las células acuerdan la organización de datos, el componente NoSQL y la configuración de mensajería; esa base no resuelve los contratos ni las reglas de negocio evaluadas. Cada célula incorpora y mantiene sus componentes y conexiones. Los alumnos no son evaluados por código inicial que haya entregado el profesor, sino por su adaptación, comprensión e integración.

Cada célula designa un enlace de integración. Es una función temporal dentro de su grupo, no una sexta célula ni una nota adicional. Los cinco enlaces coordinan nombres de servicios, puertos, configuración y datos de prueba; ninguna célula queda a cargo de reparar los servicios ajenos. El profesor administra permisos y resuelve bloqueos del entorno base. Se acuerda un computador para la demostración, sin exigir disponibilidad permanente ni URL pública.

Los cambios se proponen mediante **pull requests** (solicitudes de revisión). En contratos, revisan proveedor y consumidores afectados; en Compose y otros recursos compartidos, revisa al menos otra célula afectada. Si falta acceso o una función de revisión no está habilitada por el plan, registren el acuerdo en una issue o acta enlazada. No se exige revisión del profesor en cada cambio. No reemplacen toda la configuración común para incorporar un solo servicio.

#### Dónde queda cada evidencia

- **Repositorio de servicio:** código, pruebas propias, instrucciones, archivo para construir su contenedor, configuración de ejemplo sin secretos y automatización de comprobaciones. Su README enlaza el contrato oficial y las decisiones relevantes.
- **Frontend compartido:** código de las tres pantallas y enlaces a aportes revisables de cada célula. Una sección puede contener aportes de varios equipos; no se exigen cinco pantallas.
- **Integración:** `README.md` como índice único de entrega; `contratos/`, `arquitectura/`, `decisiones/`, `pruebas/` y `evidencias/hito-1/` y `evidencias/hito-2/` como organización sugerida. Las evidencias pueden enlazar ejecuciones y archivos de otros repositorios, sin duplicarlos.
- **Versiones:** el índice común identifica la revisión exacta —commit, etiqueta o imagen identificada— de cada servicio y del frontend usada en la demostración. No basta indicar «la última versión» de cada repositorio.

Los contratos oficiales se mantienen en `marketplace-integracion`; las copias que necesite una prueba o construcción deben identificar su versión y cómo se actualizan. El frontend consulta las APIs de las células directamente: las reglas de negocio y la saga permanecen en los servicios correspondientes.

**Entrega mínima de Compose:** frontend, servicios de las cinco células y mensajería, más la configuración de conexión al PostgreSQL externo de Supabase y al componente NoSQL acordado. Incluyan versiones identificables, volúmenes para datos que deban conservarse en contenedores, instrucciones de arranque, verificación, detención y recuperación. No es obligatorio levantar otro PostgreSQL local en PROD. Cada capacidad mantiene sus datos y accesos bajo su responsabilidad; ningún servicio accede a los datos de otro. Compose ejecuta componentes juntos, pero no los fusiona ni coordina compras.

### Ejemplos de despliegue con GitHub y herramientas gratuitas

**Ruta acordada:** sistema completo con Compose en un computador disponible, con un único ambiente PROD académico. La URL pública es opcional. La segunda ruta es una ampliación opcional, sin puntaje adicional. Los proveedores de alojamiento mencionados son ejemplos, no requisitos. «PROD» nombra el ambiente final académico con datos ficticios, no una promesa de servicio comercial. Condiciones consultadas el 26 de noviembre de 2026; revisen cuotas antes de crear recursos. Software open source ejecutado en un computador disponible no equivale a alojamiento cloud gratuito.

#### Ruta 1 · Sistema completo con Compose en un computador disponible

**Componentes y límites:** frontend React y servicios Go ejecutados con Docker Engine y Compose; PostgreSQL en Supabase como dependencia SQL externa; una base NoSQL y RabbitMQ para mensajería según los acuerdos de integración. La organización de datos, las bibliotecas y los contratos corresponden a los estudiantes; Go, React y el recurso SQL ya están definidos por el profesor. Requiere un equipo con recursos suficientes y disponibilidad durante la demostración; no exige contratar alojamiento.

1. `marketplace-integracion` fija versiones de los cinco repositorios de servicio y de `marketplace-frontend`. Incluye archivos de despliegue, ejemplos de configuración sin secretos y datos iniciales.
2. Al abrir un pull request, GitHub Actions ejecuta pruebas de contrato y comprobaciones de los componentes modificados. Si pasan, registra el identificador de la versión candidata. Actions ofrece uso gratuito de ejecutores estándar en repositorios públicos; en privados deben revisar su cuota. [GitHub: facturación de Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions).
3. En el equipo de demostración se levanta el único ambiente PROD académico con Compose. Se ejecuta el flujo común y se guarda evidencia. Las pruebas automatizadas pueden usar recursos temporales aislados sin constituir un segundo ambiente de despliegue obligatorio.
4. Se despliega una versión identificada que haya aprobado las comprobaciones de GitHub Actions. El despliegue puede ser manual y documentado; automatizarlo es opcional. [Docker: despliegue con Compose](https://docs.docker.com/compose/how-tos/production/).
5. Se comprueba desde el navegador y se registra versión, hora y resultado. Para volver atrás se conserva la versión anterior y se documenta la compatibilidad de sus datos; cambiar de imagen no revierte automáticamente una migración de base de datos.

**Ejemplo de recorrido:** pull request → Actions aprueba pruebas → versión identificada `entrega-02` → despliegue con Compose en PROD académico → compra desde el frontend. GitHub ejecuta las comprobaciones; los contenedores permanentes viven en el equipo de demostración, no en un ejecutor temporal de Actions. Si el profesor no tiene acceso por red, se demuestra por pantalla compartida y se entregan instrucciones reproducibles.

#### Ruta 2 · Frontend público gratuito y sistema completo en el equipo de demostración

El frontend puede publicarse como **sitio estático gratuito en Render**, conectado al repositorio de GitHub. Configuren directorio del frontend, comando de construcción y carpeta de salida. Los servicios, la mensajería y los componentes locales siguen en Compose; la persistencia SQL usa la conexión externa de Supabase. [Render: sitios y servicios gratuitos](https://render.com/docs/free).

1. Actions verifica el cambio. En Render se configura el despliegue después de aprobar las comprobaciones («After CI Checks Pass»), en vez de publicar cada cambio sin verificar. [Render: integración con CI](https://render.com/docs/deploys).
2. La célula A define cómo configurar la URL de la API y cada célula acuerda los orígenes permitidos por el navegador (CORS). Ningún secreto de base de datos o broker forma parte del frontend.
3. El frontend público necesita una API accesible por HTTPS para usuarios remotos. Si no cuentan con ella, usen el frontend local de la ruta 1 para la demostración completa. Una página publicada que solo llama a `localhost` no constituye un sistema accesible para todo el curso.
4. Si optan por publicar también APIs HTTP en Render Free, comprueben que la arquitectura cabe en sus límites. El plan gratuito no incluye todos los tipos de servicio; no se ofrece aquí como alojamiento gratuito garantizado para consumidores persistentes y RabbitMQ. No sustituyan la cola por llamadas HTTP solo para ajustarse al alojamiento.

**Límites relevantes de Render Free:** los servicios web se suspenden tras 15 minutos sin tráfico; no disponen de discos persistentes ni escalamiento a varias instancias, y sus horas gratuitas se comparten dentro del workspace. Si se eligiera adicionalmente su PostgreSQL gratuito, este expira a los 30 días; esa alternativa no es la base SQL provista para este trabajo. Por ello, esta ruta no garantiza alojar gratis y permanentemente todo el marketplace ni demuestra alta disponibilidad. Documenten arranque y recuperación. [Render: límites de los recursos gratuitos](https://render.com/docs/free).

**Elección confirmada para este plazo:** ruta 1 para demostrar todo el sistema; ruta 2 solo si desean además una URL pública del frontend y pueden resolver el acceso a las APIs sin comprometer la integración. Las dos tienen la misma valoración si cumplen contratos, reproducibilidad, despliegue en PROD académico y evidencia. No se otorgan puntos por contratar infraestructura.

## 4. Hito 1 · Contratos y arquitectura · 8 de diciembre

**Propósito:** acordar cómo se integrará el curso antes de completar la implementación. Vale **50% del proyecto**. No se exige el sistema completo funcionando.

### Entregables

El `README.md` de [marketplace-integracion](https://github.com/utem-arquitectura-software-2026/marketplace-integracion) es el punto único de entrada. Cada célula agrega su sección y enlaces a evidencias en los repositorios correspondientes. Para este hito debe enlazar:

1. Integrantes, enlace de integración, repositorio de servicio y aportes asignados en frontend e integración por célula; responsabilidad y límites; matriz proveedor–consumidor para cada contrato.
2. Diagrama común de contexto y de componentes ejecutables con sus datos y comunicaciones; se puede usar C4 si fue enseñado. Una vista común, con detalle por célula cuando ayude.
3. Secuencia de compra exitosa y secuencia de fallo con compensación, estados de saga y comportamiento ante resultado incierto.
4. Contratos versionados, ejemplos válidos/ inválidos y constancia de revisión de proveedor y consumidores mediante issue, pull request o acta breve.
5. Dos decisiones justificadas por célula: problema, alternativa descartada, elección y consecuencia. Incluyan la decisión que más afecta a otro equipo y la organización de sus datos en el recurso SQL provisto o componente NoSQL acordado; distingan decisiones propias de las tecnologías ya fijadas por el profesor. Adjuntan el esquema hexagonal y análisis de escalamiento y disponibilidad por célula; el mapa común representa el despliegue en PROD académico con Compose.
6. Plan de aceptación: escenarios, datos iniciales, resultado esperado y responsables de producir la evidencia. Una demostración pequeña de intercambio ofrecido o consumido, real o mediante simulador, valida al menos un contrato por célula.
7. Plan de incorporación a Compose por célula: componentes, conexiones, persistencia y configuración necesaria, incluyendo la dependencia externa de Supabase cuando corresponda, su esquema/rol propuesto y quién debe habilitarlo. No se exige todavía la compra completa funcionando. Riesgos y pendientes con responsable y fecha; indiquen qué está simulado y qué parte de la base docente ya está disponible.

**Presentación por célula:** 8 minutos de exposición y 4 de preguntas/acuerdo con consumidores. Todos intervienen. Se presenta qué ofrece, qué necesita, una secuencia, un fallo y qué evidencia validará el acuerdo. Los pares consumidores deben señalar conformidad o una discrepancia concreta.

### Rúbrica del hito 1 — 100 puntos

La misma rúbrica se aplica a las cinco células. Se evalúa su responsabilidad asignada y las interfaces que ofrece o consume. Ningún criterio exige que todas implementen saga, circuit breaker o todos los mecanismos del sistema: cada una explica su participación y las decisiones pertinentes a su alcance. Los requisitos técnicos específicos se verifican con los criterios de aceptación de la sección 2, no como criterios exclusivos de un equipo dentro de esta tabla.

| Criterio | Peso | 3 · Logrado | 2 · Parcial | 1 · Inicial | 0 · Sin evidencia |
|---|---:|---|---|---|---|
| Alcance y diseño de la solución | 20 | Define responsabilidad, límites, datos e interfaces; el diseño permite ubicar su repositorio de servicio y sus aportes al frontend y a la integración compartidos. | Diseño comprensible con una omisión menor de alcance o relación. | Límites confusos o diseño desconectado de su responsabilidad. | No presenta diseño evaluable. |
| Calidad de los contratos | 25 | Sus interfaces necesarias especifican datos y significado, ejemplos válidos e inválidos, resultados alternativos y versión, de forma que otro equipo pueda utilizarlas. | Contratos utilizables con omisiones menores que no impiden el intercambio principal. | Contratos ambiguos o incompletos que requieren supuestos del consumidor. | No presenta contratos utilizables. |
| Acuerdos y plan de integración | 20 | Proveedores y consumidores registran revisión; identifica dependencias, aportes propios a Compose/frontend, secuencia de integración y pendientes con responsables y fechas. | Hay revisión y plan, con un acuerdo o dependencia pendiente claramente identificado. | Acuerdos unilaterales o plan sin responsables ni secuencia verificable. | No hay evidencia de coordinación. |
| Justificación de decisiones | 20 | Justifica al menos dos decisiones de su alcance con problema, alternativa, consecuencias y efecto en otros; distingue decisiones propias, recursos docentes provistos y propuestas pendientes. | Una decisión completa o dos con comparación o consecuencias poco desarrolladas. | Enumera tecnologías o patrones sin justificar su ajuste al caso. | No presenta decisiones justificadas. |
| Validación y comunicación | 15 | Valida al menos un intercambio ofrecido o consumido, real o simulado, y define pruebas con resultados esperados para su función y un fallo; todos explican su aporte. | Validación o pruebas parcialmente completas, con explicación suficiente. | Solo exposición descriptiva o resultados esperados no observables. | No presenta validación ni explicación evaluable. |

## 5. Hito 2 · Sistema integrado y demostración al curso · 15 de diciembre

**Propósito:** demostrar funcionamiento y explicar decisiones usando evidencia. Vale **50% del proyecto**.

### Entregables

1. Código y revisión exacta de cada servicio y del frontend en sus repositorios. El README de `marketplace-integracion` enlaza los aportes de cada célula a su servicio, al frontend y a Compose/contratos/pruebas comunes, con pull requests o evidencia equivalente. Se informa qué base fue entregada por el profesor y qué completó el equipo.
2. Instrucciones para iniciar el sistema completo, datos de prueba y pasos de demostración. Enlacen las comprobaciones ejecutadas en GitHub Actions y registren por separado la versión desplegada en PROD académico con Compose, la verificación del flujo y el procedimiento de reversión. El despliegue manual documentado es válido; no se exige que GitHub Actions realice el despliegue. Incluyan cómo activar los fallos simulados y configurar conexiones sin revelar credenciales. Documenten migraciones y datos ficticios de su responsabilidad; no publiquen volcados ni datos de otras células.
3. Arquitectura y contratos actualizados, con cambios respecto al primer hito y aceptación de consumidores afectados.
4. Evidencias de las pruebas comunes y de los criterios de aceptación propios: resultado esperado, resultado obtenido y enlace o registro que lo demuestra. Incluyan al menos una comprobación automatizada de contrato y una del mecanismo de fallo o duplicación bajo su responsabilidad. Enlacen también los reportes SAST, DAST y de imágenes que correspondan, indicando el alcance analizado y el tratamiento de hallazgos. El DAST inicial sobre salud no acredita cobertura de las futuras APIs de negocio.
5. Registro breve de decisiones finales, limitaciones y un caso de hipótesis–verificación–adaptación por célula, señalando uso de IA cuando exista.
6. Presentación y demostración ante el grupo curso. Cada integrante explica una contribución y evidencia. Las preguntas del proyecto no sustituyen la interrogación individual, que conserva su nota propia.

### Pruebas comunes obligatorias

| Escenario | Evidencia esperada | Células principales |
|---|---|---|
| Compra exitosa | Pedido confirmado, reserva confirmada, un cobro, un despacho y avisos correspondientes; misma correlación. | Todas |
| Stock insuficiente | Compra no confirmada, sin cobro y sin despacho; razón consultable. | B, C |
| Pago rechazado | Reserva liberada una vez, pedido cancelado y sin despacho. | B, C, D, E |
| Cobro efectuado con respuesta perdida | Consulta/reconciliación identifica el cobro; no se cobra otra vez y el pedido alcanza estado coherente. | B, D |
| Compensación temporalmente fallida | Estado pendiente visible; al recuperar dependencia, la compensación concluye una sola vez. | B, C o D |
| Proveedor de pago caído | Timeout acotado, apertura del circuito, llamadas bloqueadas y recuperación mediante semiapertura. | D, B |
| Consumidor de despacho detenido | Compra confirmada, mensaje pendiente y despacho único después de reanudar consumo. | B, E |
| Mensaje duplicado e inválido | Sin despacho/aviso duplicado; mensaje inválido aislado con causa y continuidad de consumo. | E (despacho y notificaciones) |
| Dos compras por última unidad | A lo sumo una reserva aceptada; stock nunca negativo. | B, C |

Las pruebas se ejecutan antes de la exposición y se entregan sus resultados. Durante la clase se demuestra el flujo exitoso y una selección de fallos indicada por el profesor; no es necesario repetir todas las pruebas en vivo. No presenten un simulador como integración real: declaren qué partes están conectadas y cuáles sustituidas.

### Rúbrica del hito 2 — 100 puntos

Rúbrica común para las cinco células: los mecanismos y fallos se valoran según su responsabilidad. Cada una presenta evidencias de su repositorio de servicio y de sus aportes al frontend e integración; no debe implementar los patrones asignados a otra célula. E recibe una sola calificación por sus dos responsabilidades.

| Criterio | Peso | 3 · Logrado | 2 · Parcial | 1 · Inicial | 0 · Sin evidencia |
|---|---:|---|---|---|---|
| Capacidad propia y contratos | 25 | Su servicio y aporte al frontend cumplen criterios y contratos, con separación hexagonal y persistencia justificada; evidencia entradas, resultados y errores. | Cumple la función principal con un criterio o error parcialmente resuelto. | Función incompleta o solo demostrada de forma aislada con simuladores. | No hay capacidad ejecutable evaluable. |
| Participación en la integración | 20 | Su tramo opera con células reales; aporta conexiones y configuración de sus componentes en Compose, contratos revisados y evidencia rastreable del intercambio. | Se integra realmente con una discontinuidad acotada y documentada. | Integración parcial o manual que no completa su tramo. | No hay intercambio verificable. |
| Mecanismos y recuperación de fallos | 25 | Demuestra los fallos de su responsabilidad y sus garantías; explica estados, duplicados, recuperación y límites. | Mecanismos operan con una recuperación o garantía incompleta. | Configuración o explicación sin prueba del efecto, o fallo sin recuperación coherente. | No hay evidencia del mecanismo requerido. |
| Verificación y reproducibilidad | 15 | Otro equipo reproduce su aporte con instrucciones y revisiones identificadas; pruebas y Actions son verificables; el índice común registra Compose en PROD académico, conexiones configurables sin secretos, reportes de seguridad aplicables y reversión documentada. | Requiere ajustes menores o una comprobación automatizada está incompleta. | Depende de preparación no documentada o evidencia difícil de repetir. | No se puede verificar la ejecución. |
| Explicación y decisiones finales | 15 | Todos explican causalmente aportes con evidencia, justifican cambios y responden un cambio de supuesto; documentan hipótesis y verificación. | Explicación suficiente con participación o justificación parcial. | Predomina relato de tareas o respuestas memorizadas sin evidencia. | No hay explicación evaluable. |

## 6. Cálculo y aplicación de las rúbricas

Cada criterio se califica con nivel entero de 0 a 3. **Aporte = peso × nivel / 3**. Los pesos de cada hito suman 100. **Puntaje del proyecto = 0,50 × puntaje hito 1 + 0,50 × puntaje hito 2.** La conversión de puntaje a nota y su exigencia se informan por el profesor según las reglas del curso; no se fija aquí una escala nueva.

La rúbrica se aplica por célula, con evidencias comunes para la integración. Los siete repositorios no generan siete notas: cada célula recibe un puntaje por hito considerando sus aportes en los tres espacios que le corresponden (servicio propio, frontend e integración). No se califica cantidad de repositorios, commits o pull requests; se evalúan resultados y comprensión. La misma evidencia puede sustentar criterios distintos, pero no genera puntos adicionales por estar copiada en varios lugares. Un fallo ajeno no implica automáticamente la misma pérdida para todos: el profesor distingue el origen y revisa cumplimiento propio, pruebas contra el contrato acordado, reporte oportuno y colaboración en resolverlo. Una prueba con simulador acredita el contrato, pero no acredita por sí sola integración real. No se aplican descuentos adicionales fuera de los criterios por el mismo hecho.

La nota del proyecto es grupal por célula. Las explicaciones de todos aportan evidencia al criterio de comprensión; no se establece una fórmula individual adicional ni sanciones automáticas. Ausencias y situaciones especiales se resuelven según las reglas institucionales y el profesor.

## 7. Organización propuesta de las dos sesiones — 120 minutos cada una

**8 de diciembre:** 10 minutos de mapa común; 60 minutos para cinco células (8 de presentación + 4 de preguntas cada una); 35 minutos de revisión cruzada y cierre de discrepancias; 15 minutos de holgura y acuerdos. Los contratos se entregan antes de iniciar la sesión para permitir revisión; la hora concreta se informará.

**15 de diciembre:** 10 minutos para preparación; 15 para demostración común; 60 para cinco células (7 de demostración/explicación + 5 de preguntas); 25 para revisar fallos seleccionados; 10 de cierre y holgura. La demostración común tiene operadores rotativos y no asigna dirección permanente a una célula.

Preguntas orientadoras: «¿Qué cambiaría si el mensaje llega dos veces?», «¿Qué evidencia demuestra que el cobro ocurrió?», «¿Por qué descartaron la alternativa?», «¿Qué pasa si la compensación también falla?». El propósito es explicar mecanismos y decisiones con evidencia, no leer diapositivas.

## 8. Lista docente antes de publicar

- Confirmar horario de cierre y conversión a nota; entrega en GitHub, fechas y ponderaciones ya confirmadas.
- Revisar el alcance de aplicación de los contenidos confirmados; no agregar tecnologías o patrones obligatorios no enseñados.
- Asignar estudiantes a las cinco células y confirmar el dominio propuesto.
- Habilitar accesos a los siete repositorios privados; comprobar la base Compose y las plantillas/configuración iniciales. Acordar computador de demostración, esquemas/roles SQL, entrega privada de credenciales y conectividad TLS hacia Supabase. Go y React ya están definidos. Comprobar la base técnica y los controles SAST/DAST gratuitos antes de exigirlos a las células; las funcionalidades de negocio siguen pendientes.
- Mantener la interrogación individual de 35% en su planificación propia; estas dos presentaciones no resuelven su logística.

**Cambios de la versión 1.2:** distribución confirmada de 17 estudiantes en cinco células (3 + 4 + 3 + 3 + 4); despacho y notificaciones quedan bajo E; se actualizan dependencias, pruebas y agenda de ambos hitos. Se mantienen ponderaciones y criterios de las dos rúbricas.

**Control de versión:** esta propuesta desarrolla el encargo actual de marketplace y sustituye para este entregable el dominio tentativo de mesa de ayuda del documento anterior. No modifica ese archivo ni confirma por sí sola decisiones pendientes. No se actualizó `05_ESTADO_SEMESTRE.md` porque no está disponible en esta copia del proyecto.

**Cambios de la versión 1.3:** primera rúbrica común a todas las células; frontend único modular con responsabilidades repartidas; rutas ilustrativas de despliegue gratuito con GitHub y límites documentados. La decisión del frontend fue confirmada por el profesor y se acota en la versión 1.4.

**Registro histórico de la versión 1.4 — reemplazado en ambientes por la versión 1.5:** frontend único de tres pantallas (catálogo, compra y seguimiento); aportes repartidos entre las cinco células; sin microfrontends ni paneles técnicos obligatorios. Despliegue común con Compose, ambientes QA/PROD aislados y URL pública opcional. Se mantienen las ponderaciones y rúbricas.

**Cambios de la versión 1.5 — decisión confirmada:** un solo ambiente PROD académico con Docker Compose; se retira QA separado y la promoción QA→PROD de entregables y rúbricas. Sin BFF. Se explicitan siete repositorios y la responsabilidad compartida de integración sobre una base inicial docente. Las pruebas durante desarrollo y en GitHub Actions se mantienen.

**Cambios de la versión 1.6:** se incorporan organización y enlaces reales de los siete repositorios, responsabilidades por célula en servicio/frontend/integración y ubicación de evidencias. Se alinean los dos hitos y sus rúbricas comunes sin modificar pesos. Se elimina la consulta agregada del backend de Catálogo para mantener el frontend directo a APIs y sin BFF; se distingue despliegue manual de comprobaciones en Actions.

**Cambios de la versión 1.7:** React y Go confirmados por el profesor; base técnica y controles de seguridad, lint, Sonar, construcción y análisis de imágenes. El profesor configura Sonar; se mantiene una sola nota de proyecto y las ponderaciones de ambos hitos.

**Cambios de la versión 1.8:** por instrucción del profesor se retira Sonar. SAST mediante Semgrep Community Edition y DAST mediante OWASP ZAP Baseline en frontend y servicios; integración valida configuración y analiza imágenes externas. Sin cuentas ni tokens de análisis. El alcance inicial de DAST se limita a los endpoints de la base y debe ampliarse al implementar contratos.

**Cambios de la versión 1.9:** se incorpora la conexión PostgreSQL en Supabase proporcionada por el profesor, sin contraseña; se distingue recurso externo de los contenedores Compose y se documentan migraciones, configuración y separación de datos. Se consolidan Go, React, ambiente PROD único, siete repositorios, integración compartida y SAST/DAST gratuitos en una tabla de acuerdos vigentes. Se alinean entregables y rúbricas sin modificar sus ponderaciones. Los roles, esquemas y el acceso efectivo no se dan por provisionados ni comprobados.
