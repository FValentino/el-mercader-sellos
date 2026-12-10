# Planificación del Proyecto — Sistema de Gestión de Sellos

**Cliente:** Oscar Gonzales
**Proveedor:** Valentino Farias
**Fecha de inicio:** 8 de diciembre de 2026
**Duración:** 8 semanas (8 de diciembre de 2026 → 1 de febrero de 2027)
**Documento de alcance fuente:** `propuesta-sistema-sellos.md` (v1.4)
**Versión de este documento:** 1.0

---

## 1. Resumen ejecutivo

El proyecto se divide en **9 épicas** (E0–E8) y **32 specs** funcionales. Cada épica es un bloque de alcance entregable y cada spec es una unidad verificable con criterio de aceptación. La planificación está ordenada para cumplir los hitos de pago en la fecha comprometida:

- **Hito 1 (USD 105):** hoy, 8 de diciembre — base de datos definida, login de los tres roles funcionando y servicios de publicación configurados.
- **Hito 2 (USD 140):** fin de la semana 1, 14 de diciembre — pedido completo de punta a punta (boceto → aprobación → comisión/envío → comprobante → aprobación de pago).
- **Hito 3 (USD 105):** fin de la semana 7, 25 de enero — pedido pagado, producido, terminado, agrupado por librería/municipio, con hoja de ruta PDF y guía registrada.

Esto entrega **dos hitos dentro de diciembre** (USD 245) y el tercero en enero. Para lograrlo, la semana 1 se ejecuta como un *vertical slice*: el flujo completo funciona sobre un modelo representativo y con datos sembrados. La profundidad del editor, el catálogo y la administración se completan en las semanas 2–6, antes del Hito 3.

> **Advertencia de secuencia:** la propuesta original ubicaba el editor de boceto en las semanas 2–4 y el flujo de pedido en las 5–6. Esta planificación **adelanta el Hito 2 a la semana 1** por decisión comercial. El Hito 2 se valida como flujo punta a punta sobre un modelo; el editor para todas las formas/modelos y las fuentes dinámicas se consolida en las semanas 3–4. Es una decisión consciente, no una promesa de que el editor completo esté listo en la semana 1.

---

## 2. Criterio de división

- **Épica:** bloque de alcance con valor entregable y dependencias propias.
- **Spec:** comportamiento funcional verificable, con actor y criterio de aceptación. Un spec puede implementarse en una o varias tareas.
- **Orden:** dependencias técnicas primero, hitos de pago como cortes de entrega.

Las specs se agrupan por épica. Este catálogo es el *backlog funcional*; antes de implementar cada spec se expande en tareas técnicas y, cuando aplique, en un spec detallado con escenarios y pruebas.

---

## 3. Épicas y specs

### E0 — Plataforma y fundaciones (Hito 1)

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S0.1 | Infraestructura y despliegue | Supabase (us-east-1), Vercel (iad1) y Cloudflare R2 (enam) provisionados; app desplegada en URL de staging con conexión a DB y R2. |
| S0.2 | Esquema de base de datos y migraciones | Todas las tablas, enums e índices definidos; migraciones TypeORM corren limpio en local y en Supabase. |
| S0.3 | Autenticación | Login/logout con email y contraseña, sesión con cookies y recuperación de contraseña; los tres roles ingresan a su inicio. |
| S0.4 | Autorización por rol | Guards de servidor, middleware de rutas y RLS defensiva; cada rol accede solo a lo suyo y un Punto Aliado no ve otras librerías. |
| S0.5 | Shell de la aplicación | Layout, navegación por rol y design system base; experiencia consistente en mobile y desktop. |
| S0.6 | Validación técnica inicial | Spike Next.js + TypeORM + pooler de Supabase + URL firmada de R2 funcionando en el entorno de Vercel. |

### E1 — Usuarios y Puntos Aliados

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S1.1 | Gestión de usuarios | El Administrador crea, edita y desactiva usuarios; asigna rol y librería; el usuario puede iniciar sesión con ese rol. |
| S1.2 | Gestión de librerías | CRUD de las 25 librerías con municipio, contacto, porcentaje de comisión y estado; una librería inactiva no genera pedidos. |
| S1.3 | Configuración general | Parámetros del sistema (comisión por defecto, moneda, días y horas de corte) editables; aplican a nuevos pedidos y despachos. |

### E2 — Catálogo de sellos y fuentes

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S2.1 | Tipos, medidas y formas | El Administrador administra tipos, medidas y formas; solo las combinaciones activas aparecen en el wizard de pedido. |
| S2.2 | Modelos y plantillas de diseño | Cada modelo (tipo + medida + forma) tiene plantilla de secciones y, si es fechador, bloque de fecha reservado. |
| S2.3 | Fuentes precargadas | Catálogo de fuentes con licencia, activable/desactivable; las activas aparecen en el editor. |

### E3 — Toma de orden y editor de boceto

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S3.1 | Wizard de creación de pedido | El Punto Aliado elige modelo, cantidad y precio de venta; el pedido se crea con modelo y precio correctos. |
| S3.2 | Editor de boceto por secciones | El librero completa texto, tipografía, alineación y borde por sección dentro de la forma; la vista previa refleja el boceto. |
| S3.3 | Bloqueo de fecha en fechadores | El espacio de la fecha queda reservado y no admite texto del usuario. |
| S3.4 | Fuentes dinámicas | El librero sube un archivo o deja un link/lugar de descarga y una observación; el operador puede ver y verificar la fuente. |
| S3.5 | Adjuntos y observaciones | Carga de logo, foto de muestra y PDF de referencia; archivos privados accesibles al taller mediante URL firmada. |
| S3.6 | Aprobación y versionado del boceto | Se registra la autorización del cliente con fecha, usuario y copia de la imagen; modificar el boceto exige una nueva aprobación. |
| S3.7 | Envío del pedido | El librero confirma y envía el pedido; pasa a "Pendiente de pago" con su comprobante. |

### E4 — Comisiones y pagos

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S4.1 | Cálculo de comisión, neto y envío | La comisión se calcula solo sobre el precio de los sellos; el envío es dinámico y se suma íntegro al taller; los valores se guardan como snapshot en el pedido. |
| S4.2 | Carga de comprobante | El Punto Aliado sube el comprobante de transferencia y el pedido queda "Pendiente de pago". |
| S4.3 | Revisión de pago | El Operador aprueba (→ "Pagado / En producción") o rechaza con motivo (→ "Comprobante rechazado"). |
| S4.4 | Re-carga tras rechazo | El Punto Aliado ve el motivo y sube un nuevo comprobante; el pedido vuelve a "Pendiente de pago". |

### E5 — Taller y producción

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S5.1 | Bandeja de pedidos por estado | Filtros por pendiente de pago, comprobante rechazado, pagado/en producción, terminado y enviado. |
| S5.2 | Detalle de pedido | Se accede al boceto aprobado, la fuente, los adjuntos y las observaciones necesarias para fabricar. |
| S5.3 | Marcar terminado | El Operador marca el pedido como terminado con fecha y usuario. |
| S5.4 | Historial de estados | Cada transición registra quién, cuándo y por qué. |

### E6 — Logística y despachos

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S6.1 | Regla de corte miércoles/viernes | Los pedidos terminados antes del corte entran al despacho correspondiente; los posteriores pasan al siguiente. |
| S6.2 | Armado y ajuste del despacho | Agrupación automática por librería y municipio, revisable y ajustable antes de generar. |
| S6.3 | Hoja de ruta en PDF | PDF con el detalle agrupado y espacio para el número de guía; abre a escala en el software del taller. |
| S6.4 | Registro de guía y envío | Se registra el número de guía y el pedido pasa a "Enviado". |

### E7 — Entrega y acompañamiento

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S7.1 | Publicación en producción | Dominio, variables de entorno, backups y monitoreo básico; app pública estable. |
| S7.2 | Manual y videos por rol | Documentación escrita y videos para Administrador, Operador y Punto Aliado. |
| S7.3 | Soporte de 30 días | Canal y proceso de incidencias iniciados con registro. |

### E8 — Calidad, seguridad y pruebas

| ID | Spec | Criterio de aceptación |
|---|---|---|
| S8.1 | Pruebas de cálculo y servicios | Cobertura de la fórmula de comisión, snapshots, transiciones de estado y reglas de autorización. |
| S8.2 | Pruebas E2E | Flujos del Hito 2 y del Hito 3 verdes en CI. |
| S8.3 | Seguridad y permisos | Revisión de autorización por rol, RLS, archivos privados y manejo de secretos con checklist aprobado. |

---

## 4. Cronograma de 8 semanas

Semana 1 arranca el martes 8 de diciembre de 2026. Cada semana es una ventana de 7 días desde la fecha de inicio.

| Semana | Fechas | Foco | Entregable verificable |
|---|---|---|---|
| 1 | 8–14 dic | Fundaciones + vertical slice | **Hito 1 (8 dic)** + **Hito 2 (14 dic)**: flujo completo sobre un modelo representativo con datos sembrados. |
| 2 | 15–21 dic | Catálogo + administración | E1 y E2 completas; alta de usuarios, librerías, comisión y catálogo desde la UI. |
| 3 | 22–28 dic | Editor completo I | E3: todas las formas/modelos, plantillas, alineación/borde, bloqueo de fecha y fuentes dinámicas. |
| 4 | 29 dic–4 ene | Editor completo II + pagos | E3/E4 afinadas: versionado, re-aprobación, rechazo y re-carga de comprobante, historial. |
| 5 | 5–11 ene | Taller | E5 completa: bandeja, detalle, marcar terminado e historial. |
| 6 | 12–18 ene | Logística | E6 completa: corte, agrupación, hoja de ruta PDF, guía y envío. |
| 7 | 19–25 ene | Integración + QA | **Hito 3 (25 ene)**: pruebas de punta a punta, correcciones y demo del ciclo logístico. |
| 8 | 26 ene–1 feb | Publicación y entrega | E7: producción, manual, videos y arranque del soporte de 30 días. Colchón de cierre. |

**Nota de calendario:** las semanas 3 y 4 caen en fiestas de fin de año. Se planifica el editor en la semana 3 y se usa la semana 4 como colchón parcial; si la disponibilidad baja, el margen se recupera en la semana 8.

---

## 5. Hitos de pago

| Hito | Fecha objetivo | % | Importe | Qué debe poder ver o probar el cliente |
|---|---|---|---|---|
| 1 | 8 dic 2026 (hoy) | 30% | USD 105 | Base de datos definida (esquema + migraciones), login de los tres roles funcionando y servicios de publicación configurados (Supabase, Vercel, R2). |
| 2 | 14 dic 2026 | 40% | USD 140 | Un Punto Aliado arma el boceto, registra la aprobación, ve la comisión y el envío (si aplica), sube el comprobante; el Operador aprueba el pago y el pedido avanza a "Pagado / En producción". |
| 3 | 25 ene 2027 | 30% | USD 105 | Un pedido pagado, producido y terminado, agrupado por librería o municipio, con hoja de ruta en PDF y número de guía registrado. |

**Total:** USD 350. **Diciembre:** Hito 1 + Hito 2 = USD 245.

### Checklist de aceptación — Hito 1 (8 dic)

- [ ] Supabase, Vercel y R2 creados con regiones acordadas y credenciales cargadas por entorno.
- [ ] Esquema completo versionado en migraciones (ver `base-de-datos.md`).
- [ ] Login funcional para Administrador, Operador de Taller y Punto Aliado.
- [ ] Rutas protegidas por rol; el Punto Aliado no accede a datos de otras librerías.
- [ ] Deploy de staging accesible por URL pública.

### Checklist de aceptación — Hito 2 (14 dic)

- [ ] Punto Aliado crea un pedido sobre un modelo representativo.
- [ ] Arma el boceto por secciones y ve la vista previa.
- [ ] Registra la aprobación del cliente (fecha + usuario + copia).
- [ ] Ve comisión y envío; el neto coincide con la fórmula.
- [ ] Sube el comprobante; el pedido queda "Pendiente de pago".
- [ ] El Operador aprueba y el pedido pasa a "Pagado / En producción".

---

## 6. Dependencias y camino crítico

```
E0 (plataforma/DB/auth)
 └─> E1 (usuarios/librerías) ─┐
 └─> E2 (catálogo/plantillas) ─┼─> E3 (pedido/editor) ─> E4 (comisión/pago)
                               │                          └─> E5 (taller) ─> E6 (logística) ─> Hito 3
                               └─> Sembrado para Hito 2
```

- **Camino crítico:** E0 → E3 → E4 → E5 → E6. El editor (E3) es la pieza más delicada y condiciona el Hito 2 y el Hito 3.
- **Hito 2** no espera a E1/E2 completas: usa datos sembrados (un Administrador, un Operador, un Punto Aliado, una librería y un modelo).
- **Hito 3** depende de E5 + E6 terminadas.

---

## 7. Supuestos y decisiones

1. **Un pedido = un diseño de sello con cantidad.** El editor produce un boceto por pedido; la cantidad representa unidades idénticas. Si el cliente necesita varios diseños distintos en un mismo pedido, se evalúa como cambio de alcance.
2. **Tres roles** (Administrador, Operador de Taller, Punto Aliado). El "diseñador del taller" opera con el rol de Operador.
3. **Comisión por librería**, configurable; snapshot por pedido al crearse.
4. **Base de comisión = precio de venta de los sellos**, sin envío. Neto al taller = (venta − comisión) + envío.
5. **Moneda del pedido configurable** (se propone GTQ). Pendiente de confirmar con el cliente.
6. **Autorización en la capa de servicios** (backend) como control primario, con RLS como defensa en profundidad. Detalle en `login-autenticacion.md`.
7. **Archivos privados en R2**, accedidos por URL firmada desde el backend; nunca públicos.
8. **Hora de referencia:** zona horaria `America/Guatemala` para fechas de corte y auditoría.

---

## 8. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|---|---|---|
| Hito 2 en una semana exige editor + flujo completo | Alto | Entregar vertical slice sobre un modelo; adelantar plantillas base; el editor completo sigue en semanas 3–4. |
| Semanas 3–4 en fiestas de fin de año | Medio | Adelantar editor en semana 3; colchón en semana 8. |
| El cliente no entrega tipografías/comisión iniciales | Medio | Datos sembrados para Hito 2; bloquea catálogo/editor, no el flujo. |
| Fechadores con espacio mecánico mal delimitado | Medio | Bloqueo de fecha como regla de plantilla + validación en editor. |
| RLS no cubre accesos vía TypeORM | Alto | Autorización obligatoria en servicios + pruebas de permisos (S8.1/S8.3). |
| PDF de hoja de ruta no escala en el software del taller | Medio | Validación temprana con el cliente (compromiso del cliente, sección 8 de la propuesta). |
| Precisión de redondeo en comisiones | Bajo | Redondeo a 2 decimales en un único punto; pruebas unitarias. |

---

## 9. Preguntas abiertas para el cliente

1. ¿Los precios de venta se manejan en **GTQ** o en **USD**?
2. ¿Un pedido puede incluir **varios diseños distintos** o siempre es un diseño con cantidad?
3. Porcentaje de comisión inicial por cada una de las 25 librerías.
4. Tipografías con licencia para uso web e impresión (archivos o links).
5. Listado de medidas (mm) por tipo de sello.
6. Horarios exactos de corte para los despachos de miércoles y viernes.
7. ¿El "diseñador" necesita un rol separado del Operador o comparte el mismo?

---

## 10. Documentos relacionados

- `docs/base-de-datos.md` — estructura de la base de datos (fuente de verdad técnica).
- `docs/base-de-datos.es.md` — explicación en español del modelo de datos.
- `docs/login-autenticacion.md` — diseño de autenticación y autorización.
- `docs/login-autenticacion.es.md` — explicación en español del login y los permisos.
- `propuesta-sistema-sellos.md` — alcance comercial de referencia.
