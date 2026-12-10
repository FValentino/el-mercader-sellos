# Propuesta de Desarrollo — Sistema de Gestión de Sellos

**Cliente:** Oscar Gonzales
**Proveedor:** Valentino Farias
**Fecha:** 3 de diciembre de 2026
**Versión:** 1.4

---

## 1. En una frase

Un sistema web para que las librerías tomen pedidos de sellos, registren la aprobación del cliente sobre cómo quedará su sello antes de fabricarlo, y el taller organice la producción, las comisiones y los despachos en un solo lugar.

---

## 2. Qué problema resuelve

Hoy la toma de pedidos depende de mensajes, fotos y planillas. Eso genera tres problemas:

1. **Pedidos incompletos o con errores de texto**, que se descubren cuando el sello ya está fabricado.
2. **Comisiones y montos que se calculan a mano**, con riesgo de diferencias.
3. **Envíos desordenados**, sin una hoja de ruta clara para los despachos de miércoles y viernes.

El sistema ordena esas tres cosas y deja un registro de qué se pidió, qué se aprobó y qué se despachó.

---

## 3. Cómo funciona: el recorrido de un pedido

Este es el camino completo de un pedido, de principio a fin:

1. **El librero entra** con su usuario y contraseña desde cualquier navegador. No instala nada.
2. **Elige el tipo de sello**: automático, madera, fechador o bolsillo, con su medida en milímetros y su forma (redondo, ovalado, cuadrado o rectangular).
3. **Arma el boceto del sello**: el sello se divide en secciones y el librero completa cada una (texto, tipografía, alineación, borde). El sistema muestra en pantalla un boceto de cómo quedaría el sello, como referencia para el taller.
4. **Define la fuente y carga el material**: elige una fuente precargada o indica una fuente dinámica (sube el archivo o deja un link/lugar donde descargarla) para que el operario pueda observarla y verificarla. Además, puede subir una imagen del logotipo, una foto de muestra o un PDF de referencia, y agregar observaciones.
5. **Define el precio**: el librero carga el precio de venta de los sellos. El envío es dinámico (lo carga el usuario por pedido; si no aplica, no se suma). El sistema muestra la comisión de la librería y el monto neto a transferir al taller.
6. **Confirma y envía**: el librero registra que el cliente autorizó el boceto/texto, sube el comprobante de la transferencia y el sistema guarda la versión aprobada del boceto con fecha y usuario.
7. **El taller revisa el pago**: el operador revisa el comprobante, lo aprueba y el pedido pasa a producción.
8. **El taller fabrica**: el diseñador toma el boceto aprobado y la referencia de fuente/logo, prepara el sello con sus especificaciones y lo marca como terminado cuando está fabricado.
9. **Se despacha**: los pedidos terminados se agrupan por librería y municipio, se genera la hoja de ruta y se registra el número de guía.

**El cliente final no necesita cuenta ni acceso al sistema.** Es el Punto Aliado quien registra, en la plataforma, que el cliente autorizó el boceto y el texto.

---

## 4. Qué incluye el sistema

### 4.1 Usuarios y accesos

- Tres tipos de usuario, con responsabilidades distintas:
  - **Administrador:** gestiona usuarios, librerías, catálogo de productos y configuración general del sistema, incluidos los porcentajes de comisión.
  - **Operador de Taller:** revisa comprobantes, supervisa los pedidos en producción, actualiza sus estados y administra los despachos.
  - **Punto Aliado:** crea pedidos y consulta exclusivamente los pedidos y la información económica de su propia librería.
- Un Punto Aliado **no puede consultar pedidos ni información económica de otras librerías**.
- Acceso desde el navegador, sin instalar programas.

### 4.2 Catálogo y pedidos

- El sistema incluye la **administración del catálogo**: altas, cambios y desactivación de tipos, medidas, formas y precios, y también de librerías (crear, editar y desactivar).
- La **carga inicial de datos** (las 25 librerías y el catálogo de sellos) es responsabilidad del cliente.
- Creación de pedidos paso a paso, con precio de venta, comisión y monto neto calculados automáticamente. El envío es **dinámico**: se carga por pedido cuando aplica; si no aplica, no se suma.

### 4.3 Editor de boceto, fuentes y aprobación

- El librero arma un **boceto** del sello (no un arte final de imprenta): el sello se divide en secciones y completa cada una con texto, tipografía, alineación y borde dentro de la forma elegida.
- El editor trabaja con **plantillas y distribuciones definidas para cada modelo y forma**. No es un editor gráfico de posicionamiento libre: la tipografía, el tamaño y la ubicación se ajustan dentro de las restricciones de cada plantilla.
- En los fechadores, el sistema **bloquea el espacio de la fecha**, para no pisar la parte mecánica.
- **Fuentes:** el sistema incluye un catálogo de **fuentes precargadas** (definidas con el taller). Además, permite indicar una **fuente dinámica** por pedido: subir el archivo de fuente o dejar un link/lugar donde descargarla, para que el operario pueda observarla y verificarla. Se incorporarán solo fuentes con licencia para uso web e impresión.
- El librero puede cargar un logo, una foto de muestra o un PDF de referencia.
- Al registrar el Punto Aliado la autorización del cliente, el sistema guarda la **versión aprobada del boceto** con fecha, usuario y una copia de la imagen. Si el boceto se modifica después, se requiere una nueva autorización antes de continuar.
- El boceto aprobado sirve como **referencia** para el taller. El diseñador del taller realiza el arte final con sus herramientas y especificaciones; el sistema no genera el archivo de fabricación final.

### 4.4 Comisiones y pagos

- **Precio de venta:** el Punto Aliado carga el precio de venta de los sellos del pedido. El envío es **dinámico** (se carga por pedido cuando aplica; si no aplica, no se suma).
- **Comisión por librería:** el porcentaje de comisión será configurable por el administrador para cada librería. El sistema calculará automáticamente el importe de la comisión aplicando ese porcentaje sobre la base de cálculo que se define a continuación. El monto restante se mostrará como importe neto a transferir al taller.
- El porcentaje de comisión aplicado quedará registrado en cada pedido al momento de su creación, de modo que futuras modificaciones en la configuración de una librería no alteren los cálculos de pedidos anteriores. El importe base sobre el que se calcula también queda guardado en el pedido.
- El librero sube el comprobante de transferencia.
- El operador del taller revisa el comprobante y aprueba el paso de "Pendiente de pago" a "Pagado / En producción". El pago no avanza solo: siempre lo valida una persona del taller.
- Si el operador detecta errores o inconsistencias en un comprobante, podrá **rechazarlo indicando el motivo**. El pedido volverá a quedar pendiente de validación de pago y el Punto Aliado podrá adjuntar un nuevo comprobante para su revisión, consultando el motivo del rechazo. Mientras tanto, el pedido queda en estado "Comprobante rechazado".
- No se incluye un módulo independiente de gestión de comprobantes.

**Base de cálculo de la comisión:**

La comisión se calcula **solo sobre el precio de venta de los sellos**. El envío no entra en la base de cálculo y se traslada íntegro al taller cuando aplica. Ejemplo con 25%: sello 100 + envío 20; comisión = 25 (sobre 100); neto al taller = 95.

### 4.5 Módulo de taller

- Bandeja de pedidos filtrada por estado: pendiente de pago, comprobante rechazado, pagado / en producción, terminado y enviado.
- Vista detallada de cada pedido, con el boceto aprobado, la referencia de fuente, el logo o muestra adjunta y las observaciones.
- El operador marca el pedido como terminado cuando el sello físico está fabricado.

### 4.6 Módulo logístico

- **Regla básica:** los pedidos terminados antes del corte se incluyen en el despacho de miércoles o viernes. Los que se terminen después del corte pasan al siguiente despacho.
- **Agrupación automática** por estado, librería y municipio. Antes de generar el PDF se puede revisar y ajustar el listado.
- La hoja de ruta en PDF incluye el detalle de los sellos agrupados por librería y municipio, con espacio para registrar el número de guía.
- Registro del número de guía y paso al estado "Enviado".
- No se incluye un sistema complejo de planificación logística.

### 4.7 Entrega y acompañamiento

- Publicación del sistema en producción.
- **Manual de uso escrito y videos explicativos por rol**. Esto reemplaza una capacitación presencial.
- **Soporte de 30 días** después del lanzamiento para corregir errores del alcance entregado.

### 4.8 Mantenimiento y recomendación

- **Mes de prueba:** 1 mes de mantenimiento de prueba desde que la app queda terminada y publicada (febrero), para acompañar la puesta en marcha.
- **Mantenimiento mensual:** luego del mes de prueba, 6 meses de mantenimiento de **marzo a agosto** a **USD 30 mensuales** (pagos mensuales). Finalizado ese período, el mantenimiento se **renegocia**.
- Durante ese período (mes de prueba + 6 meses), el proveedor brindará **recomendación y acompañamiento** al cliente sobre el uso y la evolución del sistema.
- El mantenimiento mensual cubre correcciones y ajustes menores sobre el alcance entregado; nuevas funciones o cambios de alcance se cotizan por separado (ver sección 9).

---

## 5. Cómo se va a construir (y por qué)

El sistema será una aplicación web moderna, accesible desde el navegador. Estas son las piezas principales y para qué sirven:

| Pieza | Para qué sirve |
|---|---|
| Next.js + TypeScript | La aplicación web que usan los tres roles. |
| PostgreSQL en Supabase | La base de datos donde viven pedidos, usuarios y comisiones. |
| TypeORM | La forma en que la aplicación se comunica con la base de datos. |
| Supabase Auth | El inicio de sesión con usuario y contraseña. |
| Cloudflare R2 | Guarda los logos, las muestras, las fuentes y los comprobantes de forma privada. |
| Vercel | Publica y ejecuta la aplicación en internet. |
| Renderizado en navegador (Canvas) | Muestra el boceto del sello en pantalla a partir de las secciones y la fuente elegida. |

### 5.1 Infraestructura y costos

- Se priorizará una configuración de infraestructura que **reduzca la latencia para los usuarios de Guatemala**, considerando la disponibilidad regional de cada proveedor y la cercanía entre la aplicación y la base de datos.
- La selección definitiva de las regiones dependerá de las opciones disponibles en cada servicio y de la configuración técnica más conveniente para el proyecto. Como referencia inicial se evaluarán `us-east-1` en Supabase, `iad1` en Vercel y la ubicación más cercana disponible en Cloudflare R2 (por ejemplo, `enam`). Cada proveedor maneja sus propias regiones y mecanismos, por lo que estas referencias no constituyen una garantía de rendimiento.
- Las **cuentas de los servicios se crearán a nombre del cliente**.
- El **cliente es responsable** de los costos de infraestructura, dominio y servicios externos.
- Los planes gratuitos están sujetos a los límites y condiciones de cada proveedor; si se agotan, el servicio puede verse afectado.

---

## 6. Tiempos

El proyecto se organiza en etapas semanales. La validación técnica inicial se realiza dentro de la primera semana.

| Período | Etapa |
|---|---|
| Semana 1 | Infraestructura, usuarios y autenticación. Incluye la validación técnica inicial. |
| Semanas 2-4 | Editor de boceto por secciones y manejo de fuentes |
| Semanas 5-6 | Catálogo, pedidos, comisiones, envío dinámico y pagos |
| Semana 7 | Taller y logística |
| Semana 8 | Pruebas, correcciones y publicación |

**Duración total estimada:** 8 semanas, incluyendo la validación técnica inicial.

El editor de boceto se desarrolla primero dentro de su bloque, porque es la parte más delicada y conviene resolverla temprano.

Los tiempos dependen de que el cliente entregue los recursos y valide los avances en los plazos acordados.

---

## 7. Forma de pago

El proyecto se paga en tres hitos:

| Hito | Porcentaje | Importe | Para darlo por cumplido, el cliente debe poder ver o probar… |
|---|---|---|---|
| 1 | 30% | USD 105 | La base de datos definida, el inicio de sesión de los tres roles funcionando y los servicios de publicación configurados. |
| 2 | 40% | USD 140 | Un pedido completo de principio a fin: un Punto Aliado arma el boceto del sello, registra la aprobación, ve la comisión y el envío (si aplica), sube el comprobante; el Operador aprueba el pago y el pedido avanza. |
| 3 | 30% | USD 105 | Un pedido pagado, producido, terminado, agrupado por librería o municipio, con la hoja de ruta en PDF y el número de guía registrado. |

**Presupuesto total del proyecto:** USD 350

**Medio de pago:** ARQ (antes DolarApp).

**Importes netos:** los USD 350 y los importes por hito corresponden al monto neto que debe recibir el desarrollador. Cualquier comisión o cargo aplicado por el medio de pago que reduzca el importe recibido será asumido adicionalmente por el cliente.

La publicación en producción, el manual, los videos y el inicio del soporte de 30 días se completan como cierre del entregable final.

**Mantenimiento posterior (ver sección 4.8):** 1 mes de prueba desde la finalización/publicación de la app (febrero) y luego 6 meses de mantenimiento de marzo a agosto a USD 30 mensuales. Finalizado ese período, el mantenimiento se renegocia.

---

## 8. Qué necesitamos del cliente

Para cumplir el cronograma, el cliente se compromete a:

- Entregar las tipografías que utiliza (las que se cargarán como fuentes precargadas) y confirmar si el taller necesitará cargar fuentes dinámicas por pedido. Se incorporarán solo si tienen licencia para uso web e impresión.
- **Confirmar el porcentaje inicial de comisión de cada librería**, para configurarlo en el sistema.
- Designar a una persona responsable para validar entregables y responder consultas.
- Facilitar el acceso a las cuentas, el dominio y las credenciales necesarias para publicar el sistema.
- Revisar que la hoja de ruta en PDF se abra correctamente a escala en el software del taller.
- Responder a las validaciones dentro de **48 horas hábiles**. Si una respuesta se demora, el cronograma se corre en la misma proporción.

---

## 9. Cambios y soporte

**Cambios de alcance:** toda función, regla, estado, reporte o integración que no esté en la sección 4 se cotiza por separado antes de implementarse.

**Soporte:** 30 días desde la publicación (mes de prueba, febrero). Cada incidencia se clasifica: si es un error del alcance entregado, se corrige sin costo; si es una mejora o un cambio de alcance, se cotiza aparte.

**Mantenimiento mensual (marzo a agosto):** 6 meses a USD 30 mensuales, según lo definido en la sección 4.8. Finalizado ese período, se renegocia.

---

## 10. Aceptación

La aceptación de esta propuesta implica la conformidad con el alcance, el cronograma, la forma de pago y las exclusiones descritas.

Una vez aceptada, **este documento es la referencia de alcance durante todo el desarrollo**.

<br>

| Cliente | Proveedor |
|---|---|
| Nombre: Oscar Gonzales | Nombre: Valentino Farias |
| Firma: | Firma: |
| Fecha: | Fecha: |
