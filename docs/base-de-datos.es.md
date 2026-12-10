# Estructura de la base de datos — explicación

> Este archivo explica en lenguaje llano el diseño técnico. La fuente de verdad es el documento en inglés: [`base-de-datos.md`](./base-de-datos.md).

## La idea en una frase

La base de datos guarda tres cosas y las mantiene separadas: **quiénes entran** (usuarios y roles), **qué se vende** (catálogo y precios) y **qué pasó con cada pedido** (el boceto aprobado, la plata, el pago y el envío). Separar esas tres cosas evita que un cambio de hoy rompa un pedido de ayer.

## Cómo está organizada

**Identidad.** El sistema tiene dos capas de usuarios. Supabase maneja las credenciales en su propio esquema (`auth.users`); la aplicación guarda el perfil, el rol y a qué librería pertenece cada persona en `profiles`, enlazado por el mismo identificador. Así las contraseñas nunca viven en nuestras tablas.

**Librerías (Puntos Aliados).** Cada librería tiene un municipio y un porcentaje de comisión. Ese porcentaje es editable, pero cada pedido guarda una **copia congelada** (`snapshot`) del porcentaje y de los montos en el momento de crearse. Si mañana cambia la comisión, los pedidos viejos no se recalculan.

**Catálogo.** Los sellos se describen por tipo (automático, madera, fechador, bolsillo), forma (redondo, ovalado, cuadrado, rectangular) y medida en milímetros. La combinación de los tres es un **modelo** (`seal_models`). Cada modelo tiene una **plantilla** (`design_templates`) que define cuántas secciones tiene el boceto y, en los fechadores, qué espacio queda reservado para la fecha.

**Pedido.** Un pedido apunta a una librería, a un modelo y a un usuario que lo creó. Guarda cantidad, precio de venta, envío, comisión, base de comisión y monto neto al taller. El envío no entra en la base de comisión: se suma entero al taller.

**Boceto y aprobación.** Cada vez que se edita el boceto se crea una **versión** nueva e inmutable (`design_versions`) con su imagen. La **aprobación** (`design_approvals`) apunta a una versión concreta, con fecha, usuario y nombre del cliente final. Si el boceto cambia después, la versión aprobada deja de coincidir con la vigente y se pide una nueva autorización. Eso es lo que impide fabricar un sello con un texto que el cliente nunca aprobó.

**Archivos.** Los logos, fotos de muestra, PDF de referencia, fuentes dinámicas, comprobantes y la imagen del boceto viven en Cloudflare R2. La base solo guarda la referencia privada (`r2_key`) y los metadatos; el backend entrega enlaces firmados temporales.

**Pagos.** Los comprobantes son filas propias (`payment_receipts`) con estado pendiente, aprobado o rechazado. Un rechazo guarda el motivo y no borra el comprobante: se conserva para auditoría y se sube uno nuevo.

**Logística.** Un **despacho** (`dispatch`) agrupa **paquetes** por librería y municipio; cada paquete tiene su número de guía y agrupa los pedidos. Al registrar la guía, los pedidos pasan a "Enviado". La hoja de ruta en PDF se guarda como archivo en R2.

**Auditoría.** Cada cambio de estado del pedido deja una fila en `order_status_history` con quién, cuándo y por qué. Nada de "el pedido aparece pagado y no sabemos quién lo aprobó".

## Las reglas de oro

1. La plata se congela por pedido: cambios futuros no reescriben el pasado.
2. La aprobación es intocable: se versiona y se referencia, no se edita.
3. Nada se borra: catálogos y usuarios se desactivan; pedidos y pagos se conservan.
4. Los archivos son privados: solo se accede por enlace firmado emitido por el backend.
5. Un pedido = un diseño de sello con cantidad de unidades idénticas. Varios diseños distintos en un mismo pedido sería un cambio de alcance.

## Criterio para darla por terminada

- Las migraciones corren limpias en local y en Supabase.
- El ejemplo de comisión (venta 100 + envío 20 al 25% → comisión 25, neto 95) se verifica con una prueba automática.
- Un pedido no se puede enviar si su versión vigente no está aprobada.
- Un Punto Aliado no puede leer filas de otra librería ni por error de la aplicación ni por consulta directa.
