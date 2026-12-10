# Tablero ClickUp — Sistema de Gestión de Sellos

**Archivo para importar:** `sistema-sellos-clickup.csv`
**Contenido:** 3 hitos de pago, 9 épicas, 37 specs y tareas de detalle para el corto plazo (76 filas).
**Plan de referencia:** [`../planificacion-8-semanas.md`](../planificacion-8-semanas.md)

---

## Cómo importar

1. En ClickUp, elegí el **Space** donde va el proyecto.
2. Menú **Import** → **Spreadsheet** (importador de planillas).
3. Subí `sistema-sellos-clickup.csv`.
4. Mapeá las columnas (el importador sugiere el mapeo solo, pero revisalo):

| Columna del CSV | Campo de ClickUp |
|---|---|
| `Task ID` | Task ID |
| `Task Name` | Task Name |
| `Subtask IDs` | Subtask IDs |
| `Status` | Status |
| `Priority` | Priority |
| `Due Date` | Due Date |
| `Tags` | Tags |
| `Description` | Description |

5. Elegí **comma** como delimitador de campos múltiples (`Subtask IDs` y `Tags`).
6. Importá y revisá la vista de lista.

> Si el navegador o el Excel cambia el formato de fecha, usá `MM/DD/YYYY`. El archivo original trae `YYYY-MM-DD`.

---

## Estructura que vas a ver

```
Hito 1 / Hito 2 / Hito 3        (tareas de seguimiento, con etiqueta "Pago")
E0 ... E8                        (épicas, tareas de nivel superior)
└── S0.1 ... S8.3               (specs, subtareas de su épica)
    └── Detalle de corto plazo   (subtareas anidadas solo en Hito 1 y Hito 2)
```

- **Hitos:** son los cortes comerciales. Cambiás su estado cuando el cliente valida la entrega.
- **Épicas:** bloques de alcance. Agrupan specs.
- **Specs:** unidad funcional verificable; es lo que el cliente sigue semana a semana.
- **Detalle anidado:** solo se abrió para lo que se ejecuta ya (Hito 1 y el flujo del Hito 2). Las specs de semanas posteriores se detallan cuando se acercan, para no inflar el tablero.

---

## Etiquetas

- `Hito 1`, `Hito 2`, `Hito 3`: a qué corte contribuye la tarea.
- `Pago`: tarea de hito comercial.
- `Epica`: bloque de alcance.
- `Infra`, `DB`, `Auth`, `UI`, `Admin`, `Catalogo`, `Pedido`, `Editor`, `Pagos`, `Taller`, `Logistica`, `Entrega`, `QA`: área de trabajo.

En ClickUp podés filtrar por etiqueta para ver solo lo de un hito o un área.

---

## Cómo se sigue el avance

- **Cliente:** mira los tres hitos y las specs con fecha de entrega. Cada spec pasa de `to do` a `in progress` a `complete`.
- **Vos (dev):** además movés las tareas anidadas para mostrar el detalle diario.
- **Fechas:** reflejan el cronograma de 8 semanas. La semana 1 concentra el Hito 1 y el Hito 2; por eso varias specs tienen fecha 8 o 14 de diciembre.

---

## Notas de importación

- El estado viene como `to do`. Si tu Space usa estados en español (`pendiente`, `en curso`, `listo`), ClickUp te deja mapearlos en el paso de importación.
- Las prioridades usan `Urgent`, `High`, `Normal`, `Low` (valores estándar de ClickUp).
- Los hitos (IDs 10, 20, 30) son tareas independientes; no cuelgan de una épica porque atraviesan varias.
- Si preferís épicas como **Listas** en lugar de tareas padre, avisame y genero una variante del archivo.
