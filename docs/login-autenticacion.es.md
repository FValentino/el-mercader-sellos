# Login y permisos — explicación

> Este archivo explica en lenguaje llano el diseño técnico. La fuente de verdad es el documento en inglés: [`login-autenticacion.md`](./login-autenticacion.md).

## La idea en una frase

El login no solo abre la puerta: decide **quién es cada persona y qué puede ver**. Un Punto Aliado entra y ve únicamente su librería; el Operador ve el taller; el Administrador ve todo. Esa separación se controla en el servidor, no en la pantalla del navegador.

## Cómo funciona el login

- Las credenciales las maneja **Supabase Auth** (email y contraseña). La aplicación nunca guarda contraseñas.
- Al iniciar sesión se crea una **sesión en cookies** del servidor, que se refresca sola en cada visita.
- **No hay registro público**: el Administrador crea los usuarios y les asigna su rol y, si es Punto Aliado, su librería.
- Recuperar contraseña es por email; el enlace permite definir una nueva.

## Los tres roles

- **Administrador:** gestiona usuarios, librerías, catálogo y configuración. Se lo trata como superusuario para dar soporte.
- **Operador de Taller:** revisa comprobantes, mueve el pedido en producción y administra los despachos.
- **Punto Aliado:** crea pedidos y consulta solo su librería. No puede ver pedidos ni plata de otras librerías.

## Dónde se controla el permiso

Hay cuatro capas, y se usan todas:

1. **Middleware de rutas:** si no hay sesión o el rol no corresponde, ni siquiera entra a la pantalla.
2. **Guardas del servidor:** antes de ejecutar una acción se verifica el rol real y el estado de la cuenta.
3. **Filtro por librería en cada consulta:** cuando un Punto Aliado pide pedidos, la consulta ya viene acotada a su librería. No depende de que "no toque el botón de otro".
4. **Segregación a nivel de fila en la base (RLS):** una red de seguridad extra, en caso de que algún día se acceda directo a la base.

La regla clave: el rol y la librería se leen **siempre del servidor**, jamás del cuerpo del pedido ni de lo que manda el navegador.

## Qué pasa con los archivos

Los comprobantes, logos y muestras están en Cloudflare R2 como archivos privados. Para verlos, el backend revisa que quien pide tenga permiso sobre ese pedido y recién ahí entrega un enlace firmado temporal. Nunca hay URLs públicas.

## Criterio para darlo por terminado (Hito 1)

- Los tres roles inician sesión y caen en su pantalla de inicio.
- Cada rol queda bloqueado de las rutas de los otros.
- Un Punto Aliado no puede leer pedidos de otra librería ni cambiando la URL ni llamando directo a la API.
- Un usuario desactivado no entra.
- La recuperación de contraseña funciona completa.
- Todo esto se cumple en el entorno de staging publicado.
