"use client";

import Link from "next/link";
import {
  type ChangeEvent,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";

type StampShape = "rectangle" | "circle" | "none";
type ElementKind = "text" | "arc-top" | "arc-bottom" | "line" | "checkbox" | "emblem" | "image";
type TextAlign = "left" | "center" | "right";

interface StampElement {
  id: number;
  kind: ElementKind;
  text: string;
  x: number;
  y: number;
  size: number;
  width: number;
  align: TextAlign;
  bold: boolean;
  image?: string;
}

const INITIAL_ELEMENTS: StampElement[] = [
  {
    id: 1,
    kind: "arc-top",
    text: "COMITÉ DE RODEO · SAN LUIS TECUÁN",
    x: 50,
    y: 30,
    size: 2.7,
    width: 90,
    align: "center",
    bold: true,
  },
  {
    id: 2,
    kind: "emblem",
    text: "",
    x: 50,
    y: 45,
    size: 11,
    width: 25,
    align: "center",
    bold: true,
  },
  {
    id: 3,
    kind: "text",
    text: "SELLOS TECUÁN",
    x: 50,
    y: 64,
    size: 4.2,
    width: 76,
    align: "center",
    bold: true,
  },
  {
    id: 4,
    kind: "arc-bottom",
    text: "ASOCIACIÓN DEPORTIVA · DESDE 1987",
    x: 50,
    y: 70,
    size: 2.6,
    width: 90,
    align: "center",
    bold: true,
  },
];

const SHAPES: { value: StampShape; label: string; detail: string }[] = [
  { value: "circle", label: "Circular", detail: "Texto en arco y anillos" },
  { value: "rectangle", label: "Rectangular", detail: "Marco para organizar" },
  { value: "none", label: "Sin marco", detail: "Composición libre" },
];

const MAX_ELEMENTS = 12;
const RING_OPTIONS = [1, 2, 3] as const;
const ELEMENT_TOOLS: ElementKind[] = [
  "text",
  "arc-top",
  "arc-bottom",
  "line",
  "checkbox",
  "emblem",
  "image",
];

function StampMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 32 32" fill="none">
        <path
          d="M7 9.5h18v13H7zM11 13h10M11 17h7"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12 22.5v3h8v-3"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function ShapeIcon({ shape }: { shape: StampShape }) {
  return <span className={`shape-icon shape-icon--${shape}`} aria-hidden="true" />;
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="m5 10 3.2 3.2L15.5 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ElementIcon({ kind }: { kind: ElementKind }) {
  if (kind === "arc-top" || kind === "arc-bottom") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M3 17a10 10 0 0 1 18 0M6 17h12"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (kind === "line") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 12h16" stroke="currentColor" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === "checkbox") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
        <path d="m7.5 12 3 3 6-7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "emblem" || kind === "image") {
    return (
      <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.5" />
        <path d="m12 6 1.7 3.6 4 .6-2.9 2.8.7 4L12 15.1l-3.5 1.9.7-4-2.9-2.8 4-.6L12 6Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 6h14M5 12h14M5 18h10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function elementLabel(kind: ElementKind) {
  switch (kind) {
    case "arc-top":
      return "Texto curvo superior";
    case "arc-bottom":
      return "Texto curvo inferior";
    case "line":
      return "Línea";
    case "checkbox":
      return "Casilla";
    case "emblem":
      return "Emblema";
    case "image":
      return "Imagen";
    default:
      return "Texto";
  }
}

function makeElement(id: number, kind: ElementKind): StampElement {
  const defaults: Record<ElementKind, Omit<StampElement, "id" | "kind">> = {
    text: {
      text: "Escribí tu texto",
      x: 50,
      y: 50,
      size: 4.2,
      width: 76,
      align: "center",
      bold: true,
    },
    "arc-top": {
      text: "TEXTO CURVO SUPERIOR",
      x: 50,
      y: 30,
      size: 2.6,
      width: 90,
      align: "center",
      bold: true,
    },
    "arc-bottom": {
      text: "TEXTO CURVO INFERIOR",
      x: 50,
      y: 70,
      size: 2.6,
      width: 90,
      align: "center",
      bold: true,
    },
    line: {
      text: "",
      x: 50,
      y: 50,
      size: 0.4,
      width: 62,
      align: "center",
      bold: false,
    },
    checkbox: {
      text: "Texto de la casilla",
      x: 50,
      y: 50,
      size: 3.2,
      width: 68,
      align: "left",
      bold: false,
    },
    emblem: {
      text: "",
      x: 50,
      y: 50,
      size: 10,
      width: 25,
      align: "center",
      bold: true,
    },
    image: {
      text: "",
      x: 50,
      y: 50,
      size: 12,
      width: 30,
      align: "center",
      bold: false,
    },
  };

  return { id, kind, ...defaults[kind] };
}

export function StampDesigner() {
  const [shape, setShape] = useState<StampShape>("circle");
  const [rings, setRings] = useState(2);
  const [elements, setElements] = useState<StampElement[]>(INITIAL_ELEMENTS);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [nextId, setNextId] = useState(5);
  const [showReadyMessage, setShowReadyMessage] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");
  const [mobilePanel, setMobilePanel] = useState<"add" | "design" | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);
  const addPanelRef = useRef<HTMLElement | null>(null);
  const designPanelRef = useRef<HTMLElement | null>(null);
  const addPanelButtonRef = useRef<HTMLButtonElement | null>(null);
  const designPanelButtonRef = useRef<HTMLButtonElement | null>(null);
  const draggingId = useRef<number | null>(null);
  const dragOffset = useRef({ x: 0, y: 0 });
  const selectedElement = elements.find((element) => element.id === selectedId);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 900px)");
    const updateViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
      if (!mediaQuery.matches) setMobilePanel(null);
    };

    updateViewport();
    mediaQuery.addEventListener("change", updateViewport);
    return () => mediaQuery.removeEventListener("change", updateViewport);
  }, []);

  useEffect(() => {
    if (!isMobileViewport || !mobilePanel) return;

    const panel = mobilePanel === "add" ? addPanelRef.current : designPanelRef.current;
    const trigger =
      mobilePanel === "add" ? addPanelButtonRef.current : designPanelButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel?.querySelector<HTMLButtonElement>(".mobile-panel-close")?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMobilePanel(null);
        return;
      }

      if (event.key !== "Tab" || !panel) return;

      const focusable = Array.from(
        panel.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((element) => element.getClientRects().length > 0);

      if (!focusable.length) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !panel.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (
        !event.shiftKey &&
        (document.activeElement === last || !panel.contains(document.activeElement))
      ) {
        event.preventDefault();
        first.focus();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      trigger?.focus();
    };
  }, [isMobileViewport, mobilePanel]);

  function updateElement(id: number, updates: Partial<StampElement>) {
    setElements((current) =>
      current.map((element) =>
        element.id === id ? { ...element, ...updates } : element,
      ),
    );
    setShowReadyMessage(false);
  }

  function addElement(kind: ElementKind) {
    if (elements.length >= MAX_ELEMENTS) return;
    if (kind === "image") {
      uploadRef.current?.click();
      return;
    }

    const element = makeElement(nextId, kind);
    setElements((current) => [...current, element]);
    setSelectedId(element.id);
    setNextId((current) => current + 1);
    setShowReadyMessage(false);
  }

  function handleImageUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setUploadMessage("Elegí un archivo de imagen para agregarlo al sello.");
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => {
      setUploadMessage("No se pudo leer la imagen. Probá con otro archivo.");
    };
    reader.onload = () => {
      if (typeof reader.result !== "string") {
        setUploadMessage("No se pudo leer la imagen. Probá con otro archivo.");
        return;
      }

      if (elements.length >= MAX_ELEMENTS) return;
      const element = { ...makeElement(nextId, "image"), image: reader.result };
      setElements((current) => [...current, element]);
      setSelectedId(element.id);
      setNextId((current) => current + 1);
      setUploadMessage("");
      setShowReadyMessage(false);
    };
    reader.readAsDataURL(file);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>, id: number) {
    const canvas = canvasRef.current;
    const element = elements.find((item) => item.id === id);
    if (!canvas || !element) return;

    event.preventDefault();
    draggingId.current = id;
    setSelectedId(id);
    const bounds = canvas.getBoundingClientRect();
    dragOffset.current = {
      x: ((event.clientX - bounds.left) / bounds.width) * 100 - element.x,
      y: ((event.clientY - bounds.top) / bounds.height) * 100 - element.y,
    };
    canvas.setPointerCapture(event.pointerId);
  }

  function handleCanvasPointerMove(event: PointerEvent<HTMLDivElement>) {
    const id = draggingId.current;
    const canvas = canvasRef.current;
    if (id === null || !canvas) return;

    const bounds = canvas.getBoundingClientRect();
    const x = Math.min(
      94,
      Math.max(
        6,
        ((event.clientX - bounds.left) / bounds.width) * 100 -
          dragOffset.current.x,
      ),
    );
    const y = Math.min(
      94,
      Math.max(
        6,
        ((event.clientY - bounds.top) / bounds.height) * 100 -
          dragOffset.current.y,
      ),
    );
    updateElement(id, { x, y });
  }

  function handleCanvasPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.target !== event.currentTarget) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const curvedElements = elements.filter(
      (element) => element.kind === "arc-top" || element.kind === "arc-bottom",
    );

    for (const element of curvedElements.reverse()) {
      const path = canvas.querySelector<SVGPathElement>(
        `[data-arc-id="${element.id}"]`,
      );
      const transform = path?.getScreenCTM();
      if (!path || !transform) continue;

      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
        transform.inverse(),
      );
      if (path.isPointInStroke(point)) {
        handlePointerDown(event, element.id);
        return;
      }
    }

    setSelectedId(null);
  }

  function resetDesign() {
    setShape("circle");
    setRings(2);
    setElements(INITIAL_ELEMENTS);
    setSelectedId(null);
    setNextId(5);
    setShowReadyMessage(false);
    setUploadMessage("");
  }

  return (
    <main className="designer-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="El Mercader Sellos, inicio">
          <StampMark />
          <span className="brand-copy">
            <span className="brand-name">el mercader</span>
            <span className="brand-caption">SELLOS PERSONALIZADOS</span>
          </span>
        </Link>

        <div className="topbar-center">
          <span className="demo-dot" />
          Modo demo
        </div>

        <div className="topbar-right">
          <span className="saved-indicator">
            <span />
            Borrador
          </span>
          <span className="user-avatar" aria-label="Tu perfil">
            V
          </span>
        </div>
      </header>

      <section className="designer-content">
        <div className="intro-row">
          <div className="intro-copy">
            <p className="eyebrow">TU SELLO, A TU MANERA</p>
            <h1>Diseñá tu sello</h1>
            <p className="intro-description">
              Sumá y acomodá elementos para crear un diseño propio.
            </p>
          </div>
          <div className="step-indicator" aria-label="Paso 1 de 3">
            <span className="step-current">01</span>
            <span className="step-line" />
            <span>02</span>
            <span className="step-line" />
            <span>03</span>
            <span className="step-label">DISEÑO</span>
          </div>
        </div>

        <div className="studio-grid">
          {isMobileViewport && mobilePanel && (
            <button
              className="mobile-panel-backdrop"
              type="button"
              aria-label="Cerrar panel"
              onClick={() => setMobilePanel(null)}
            />
          )}

          <aside
            ref={addPanelRef}
            id="add-elements-panel"
            className={`editor-panel editor-panel--add${mobilePanel === "add" ? " is-mobile-open" : ""}`}
            aria-label="Agregar elementos al diseño"
            role={isMobileViewport && mobilePanel === "add" ? "dialog" : undefined}
            aria-modal={isMobileViewport && mobilePanel === "add"}
          >
            <button
              className="mobile-panel-close"
              type="button"
              aria-label="Cerrar Agregar elementos"
              onClick={() => setMobilePanel(null)}
            >
              ×
            </button>
            <div className="panel-heading">
              <div>
                <p className="panel-eyebrow">HERRAMIENTAS</p>
                <h2>Agregar elementos</h2>
              </div>
            </div>

            <section className="editor-section shape-section">
              <div className="section-title-group">
                <span className="section-number">01</span>
                <div>
                  <h3>Forma y contorno</h3>
                  <p>Elegí una base para tu composición</p>
                </div>
              </div>

              <div className="shape-options" role="group" aria-label="Forma del sello">
                {SHAPES.map((option) => (
                  <button
                    className={`shape-option${shape === option.value ? " is-selected" : ""}`}
                    key={option.value}
                    type="button"
                    aria-pressed={shape === option.value}
                    onClick={() => {
                      setShape(option.value);
                      if (option.value === "none") setRings(0);
                      else if (rings === 0) setRings(1);
                      setShowReadyMessage(false);
                    }}
                  >
                    <span className="shape-option-top">
                      <ShapeIcon shape={option.value} />
                      {shape === option.value && (
                        <span className="option-check">
                          <CheckIcon />
                        </span>
                      )}
                    </span>
                    <span className="shape-option-label">{option.label}</span>
                    <span className="shape-option-detail">{option.detail}</span>
                  </button>
                ))}
              </div>
              {shape !== "none" && (
                <fieldset className="ring-control">
                  <legend>Anillos del marco</legend>
                  <div className="ring-options">
                    {RING_OPTIONS.map((count) => (
                      <button
                        className={`ring-option${rings === count ? " is-selected" : ""}`}
                        key={count}
                        type="button"
                        aria-pressed={rings === count}
                        onClick={() => setRings(count)}
                      >
                        <span className="ring-option-icon" aria-hidden="true">
                          {Array.from({ length: count }, (_, index) => (
                            <span key={index} />
                          ))}
                        </span>
                        <span>{count}</span>
                      </button>
                    ))}
                  </div>
                </fieldset>
              )}
            </section>

            <section className="editor-section available-elements-section">
              <div className="section-title-group">
                <span className="section-number">02</span>
                <div>
                  <h3>Elementos</h3>
                  <p>Agregá una pieza al sello</p>
                </div>
              </div>

              <div className="element-tools">
                {ELEMENT_TOOLS.map((kind) => (
                  <button
                    className="element-tool"
                    key={kind}
                    type="button"
                    onClick={() => addElement(kind)}
                    disabled={elements.length >= MAX_ELEMENTS}
                  >
                    <ElementIcon kind={kind} />
                    <span>{kind === "checkbox" ? "Casilla + texto" : elementLabel(kind)}</span>
                  </button>
                ))}
              </div>
              <p className="tool-hint">
                La casilla sirve para sellos tipo checklist: “Completo”, “Firma”, etc.
              </p>
              <input
                className="image-upload-input"
                ref={uploadRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                aria-label="Elegir imagen para el sello"
              />
              {uploadMessage && (
                <p className="upload-message" role="alert">
                  {uploadMessage}
                </p>
              )}
            </section>
          </aside>

          <section className="paper-stage" aria-label="Vista previa del sello">
            <div
              className="mobile-panel-actions"
              role="group"
              aria-label="Paneles del diseñador"
            >
              <button
                ref={addPanelButtonRef}
                type="button"
                aria-controls="add-elements-panel"
                aria-expanded={isMobileViewport && mobilePanel === "add"}
                onClick={() =>
                  setMobilePanel((current) => (current === "add" ? null : "add"))
                }
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M10 4v12M4 10h12"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                  />
                </svg>
                <span>Agregar</span>
              </button>
              <button
                ref={designPanelButtonRef}
                type="button"
                aria-controls="design-elements-panel"
                aria-expanded={isMobileViewport && mobilePanel === "design"}
                onClick={() =>
                  setMobilePanel((current) => (current === "design" ? null : "design"))
                }
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M4 5h12M4 10h12M4 15h12"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <circle cx="2.5" cy="5" r=".7" fill="currentColor" />
                  <circle cx="2.5" cy="10" r=".7" fill="currentColor" />
                  <circle cx="2.5" cy="15" r=".7" fill="currentColor" />
                </svg>
                <span>Diseño</span>
              </button>
            </div>
            <div className="paper-toolbar">
              <div className="document-title">
                <span className="document-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path
                      d="M5 2.8h6.4L15.5 7v10.2H5V2.8Z"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M11 3v4h4M7.5 10h5.5M7.5 13h5.5"
                      stroke="currentColor"
                      strokeWidth="1.3"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                Mi diseño
                <span className="document-status">Sin guardar</span>
              </div>
              <button
                className="reset-button"
                type="button"
                onClick={resetDesign}
              >
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M3.5 9.8a6.6 6.6 0 1 0 1.8-4.4L3.5 7M3.5 3.8V7h3.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Restablecer
              </button>
            </div>

            <div className="paper-wrap">
              <article className="paper">
                <div className="paper-heading">
                  <span className="paper-kicker">EL MERCADER · SELLOS</span>
                  <span className="paper-rule" />
                  <span className="paper-note">PREVISUALIZACIÓN</span>
                </div>

                <div className="stamp-canvas-wrap">
                  <div
                    className="stamp-canvas"
                    ref={canvasRef}
                    onPointerMove={handleCanvasPointerMove}
                    onPointerUp={() => {
                      draggingId.current = null;
                    }}
                    onPointerCancel={() => {
                      draggingId.current = null;
                    }}
                    onPointerDown={handleCanvasPointerDown}
                    aria-label="Lienzo del sello. Arrastrá los elementos para ubicarlos."
                  >
                    {shape !== "none" && (
                      <svg
                        className={`stamp-rings stamp-rings--${shape}`}
                        viewBox="0 0 360 360"
                        aria-hidden="true"
                      >
                        {Array.from({ length: rings }, (_, index) => {
                          const inset = 9 + index * 12;
                          const size = 360 - inset * 2;
                          return shape === "circle" ? (
                            <circle
                              cx="180"
                              cy="180"
                              r={size / 2}
                              key={index}
                            />
                          ) : (
                            <rect
                              x={inset}
                              y={inset}
                              width={size}
                              height={size}
                              rx="4"
                              key={index}
                            />
                          );
                        })}
                      </svg>
                    )}
                    {elements.map((element) => {
                      const isCurved =
                        element.kind === "arc-top" ||
                        element.kind === "arc-bottom";

                      return (
                      <div
                        className={`canvas-element canvas-element--${element.kind}${selectedId === element.id ? " is-active" : ""}`}
                        key={element.id}
                        style={{
                          left: `${element.x}%`,
                          top: `${element.y}%`,
                          width: `${element.width}%`,
                          fontSize: `${element.size}cqw`,
                          fontWeight: element.bold ? 700 : 400,
                          textAlign: element.align,
                          justifyContent:
                            element.kind === "checkbox"
                              ? element.align === "left"
                                ? "flex-start"
                                : element.align === "right"
                                  ? "flex-end"
                                  : "center"
                              : undefined,
                        }}
                        role={isCurved ? undefined : "button"}
                        tabIndex={isCurved ? undefined : 0}
                        aria-label={`${elementLabel(element.kind)}: ${element.text || "elemento"}`}
                        onPointerDown={
                          isCurved
                            ? undefined
                            : (event) => handlePointerDown(event, element.id)
                        }
                        onKeyDown={
                          isCurved
                            ? undefined
                            : (event) => {
                                if (event.key === "Enter" || event.key === " ") {
                                  event.preventDefault();
                                  setSelectedId(element.id);
                                }
                              }
                        }
                      >
                        {(element.kind === "arc-top" ||
                          element.kind === "arc-bottom") && (
                          <>
                            <svg
                              className="arc-text"
                              viewBox="0 0 360 200"
                              aria-hidden="true"
                            >
                              <defs>
                                <path
                                  id={`arc-${element.id}`}
                                  d={
                                    element.kind === "arc-top"
                                      ? "M 22 180 A 158 158 0 0 1 338 180"
                                      : "M 22 20 A 158 158 0 0 0 338 20"
                                  }
                                />
                              </defs>
                              <path
                                data-arc-id={element.id}
                                d={
                                  element.kind === "arc-top"
                                    ? "M 22 180 A 158 158 0 0 1 338 180"
                                    : "M 22 20 A 158 158 0 0 0 338 20"
                                }
                                fill="none"
                                stroke="transparent"
                                strokeWidth="18"
                              />
                              <text>
                                <textPath
                                  href={`#arc-${element.id}`}
                                  startOffset="50%"
                                  textAnchor="middle"
                                >
                                  {element.text || "ESCRIBÍ TU TEXTO"}
                                </textPath>
                              </text>
                            </svg>
                          </>
                        )}
                        {element.kind === "text" && (
                          <span>{element.text || "Tu texto"}</span>
                        )}
                        {element.kind === "line" && <span className="rule-line" />}
                        {element.kind === "checkbox" && (
                          <span className="checkbox-content">
                            <span className="stamp-checkbox" />
                            <span>{element.text || "Opción"}</span>
                          </span>
                        )}
                        {element.kind === "emblem" && (
                          <svg
                            className="stamp-emblem"
                            viewBox="0 0 100 100"
                            fill="none"
                            aria-hidden="true"
                          >
                            <circle cx="50" cy="50" r="38" />
                            <circle cx="50" cy="50" r="31" />
                            <path d="M50 28 56 43l16 1-12 11 4 16-14-9-14 9 4-16-12-11 16-1 6-15Z" />
                            <path d="M38 52h24M50 43v26" />
                          </svg>
                        )}
                        {element.kind === "image" && element.image && (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={element.image} alt="" draggable={false} />
                        )}
                      </div>
                      );
                    })}
                  </div>
                  <p className="stage-caption">
                    Arrastrá cada elemento para acomodarlo en el sello
                  </p>
                </div>

                <div className="paper-footer">
                  <span>VISTA DE DISEÑO</span>
                  <span>01 / 01</span>
                </div>
              </article>
            </div>
          </section>

          <aside
            ref={designPanelRef}
            id="design-elements-panel"
            className={`editor-panel editor-panel--design${mobilePanel === "design" ? " is-mobile-open" : ""}`}
            aria-label="Elementos agregados al diseño"
            role={isMobileViewport && mobilePanel === "design" ? "dialog" : undefined}
            aria-modal={isMobileViewport && mobilePanel === "design"}
          >
            <button
              className="mobile-panel-close"
              type="button"
              aria-label="Cerrar Diseño actual"
              onClick={() => setMobilePanel(null)}
            >
              ×
            </button>
            <div className="panel-heading">
              <div>
                <p className="panel-eyebrow">TU COMPOSICIÓN</p>
                <h2>Diseño actual</h2>
              </div>
              <span className="live-badge">
                <span />
                EN VIVO
              </span>
            </div>

            <section className="editor-section added-elements-section">
              <div className="elements-heading">
                <div className="section-title-group">
                  <span className="section-number">03</span>
                  <div>
                    <h3>Elementos agregados</h3>
                    <p>Seleccioná una pieza para editarla</p>
                  </div>
                </div>
                <span className="layer-count">
                  {String(elements.length).padStart(2, "0")}{" "}
                  <span>/ {MAX_ELEMENTS}</span>
                </span>
              </div>

              <div className="element-list" role="list" aria-label="Elementos del diseño">
                {elements.map((element) => (
                  <div
                    className={`element-list-item${selectedId === element.id ? " is-selected" : ""}`}
                    key={element.id}
                    role="listitem"
                  >
                    <button
                      className="element-list-select"
                      type="button"
                      onClick={() => setSelectedId(element.id)}
                      aria-label={`Seleccionar ${elementLabel(element.kind)}`}
                    >
                      <ElementIcon kind={element.kind} />
                      <span className="element-list-copy">
                        <strong>{elementLabel(element.kind)}</strong>
                        <small>{element.text || (element.kind === "image" ? "Imagen propia" : "Sin texto")}</small>
                      </span>
                      <span className="element-position">
                        {Math.round(element.x)},{Math.round(element.y)}
                      </span>
                    </button>
                    <button
                      className="delete-element"
                      type="button"
                      aria-label={`Eliminar ${elementLabel(element.kind)}`}
                      onClick={() => {
                        setElements((current) =>
                          current.filter((item) => item.id !== element.id),
                        );
                        if (selectedId === element.id) setSelectedId(null);
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            </section>

            {selectedElement && (
              <section className="element-inspector" aria-label="Propiedades del elemento">
                <div className="inspector-heading">
                  <div>
                    <p className="panel-eyebrow">ELEMENTO SELECCIONADO</p>
                    <h3>{elementLabel(selectedElement.kind)}</h3>
                  </div>
                  <button
                    type="button"
                    className="inspector-close"
                    aria-label="Cerrar propiedades"
                    onClick={() => setSelectedId(null)}
                  >
                    ×
                  </button>
                </div>
                {(selectedElement.kind === "text" ||
                  selectedElement.kind === "arc-top" ||
                  selectedElement.kind === "arc-bottom" ||
                  selectedElement.kind === "checkbox") && (
                  <>
                    <label className="property-label" htmlFor="selected-element-text">
                      Contenido
                    </label>
                    <textarea
                      id="selected-element-text"
                      className="element-text-input"
                      rows={2}
                      maxLength={100}
                      value={selectedElement.text}
                      onChange={(event) =>
                        updateElement(selectedElement.id, {
                          text: event.target.value,
                        })
                      }
                    />
                    {(selectedElement.kind === "text" ||
                      selectedElement.kind === "checkbox") && (
                      <div className="inspector-inline">
                        <label className="property-label" htmlFor="selected-element-align">
                          Alineación del contenido
                        </label>
                        <select
                          id="selected-element-align"
                          className="align-select"
                          value={selectedElement.align}
                          onChange={(event) => {
                            const align = event.target.value;
                            if (align === "left" || align === "center" || align === "right") {
                              updateElement(selectedElement.id, { align });
                            }
                          }}
                        >
                          <option value="left">Izquierda</option>
                          <option value="center">Centro</option>
                          <option value="right">Derecha</option>
                        </select>
                      </div>
                    )}
                    {selectedElement.kind === "text" && (
                      <p className="align-hint">
                        Alinea las líneas dentro del bloque; la posición mueve el bloque entero.
                      </p>
                    )}
                  </>
                )}
                <label className="property-label" htmlFor="selected-element-size">
                  Tamaño <span>{selectedElement.size.toFixed(1)}</span>
                </label>
                <input
                  id="selected-element-size"
                  className="property-range"
                  type="range"
                  min={selectedElement.kind === "line" ? "0.2" : "1.5"}
                  max={selectedElement.kind === "emblem" || selectedElement.kind === "image" ? "18" : "8"}
                  step="0.1"
                  value={selectedElement.size}
                  onChange={(event) =>
                    updateElement(selectedElement.id, {
                      size: Number(event.target.value),
                    })
                  }
                />
                {selectedElement.kind !== "arc-top" &&
                  selectedElement.kind !== "arc-bottom" &&
                  selectedElement.kind !== "line" && (
                    <div className="inspector-inline">
                      <label className="property-label" htmlFor="selected-element-width">
                        Ancho
                      </label>
                      <input
                        id="selected-element-width"
                        className="width-range"
                        type="range"
                        min="15"
                        max="100"
                        value={selectedElement.width}
                        onChange={(event) =>
                          updateElement(selectedElement.id, {
                            width: Number(event.target.value),
                          })
                        }
                      />
                      <span className="range-value">{Math.round(selectedElement.width)}%</span>
                    </div>
                  )}
                <div className="position-controls">
                  <label>
                    X
                    <input
                      type="number"
                      min="6"
                      max="94"
                      value={Math.round(selectedElement.x)}
                      onChange={(event) =>
                        updateElement(selectedElement.id, {
                          x: Math.min(94, Math.max(6, Number(event.target.value))),
                        })
                      }
                    />
                  </label>
                  <label>
                    Y
                    <input
                      type="number"
                      min="6"
                      max="94"
                      value={Math.round(selectedElement.y)}
                      onChange={(event) =>
                        updateElement(selectedElement.id, {
                          y: Math.min(94, Math.max(6, Number(event.target.value))),
                        })
                      }
                    />
                  </label>
                  <span className="position-hint">o arrastralo en la hoja</span>
                </div>
              </section>
            )}

            <div className="panel-bottom">
              <div className="price-note">
                <span className="price-icon" aria-hidden="true">
                  <svg viewBox="0 0 20 20" fill="none">
                    <path
                      d="M10 17a7 7 0 1 0 0-14 7 7 0 0 0 0 14Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M10 6v8m2-6.2c-.4-.7-1.1-1-2-1-1 0-1.8.6-1.8 1.4 0 2.2 3.8 1.1 3.8 3.3 0 .9-.8 1.5-2 1.5-.9 0-1.7-.4-2.1-1.1"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                <span>
                  <strong>Precio a medida</strong>
                  <small>Lo definimos según tu diseño</small>
                </span>
              </div>
              <button
                className="continue-button"
                type="button"
                onClick={() => setShowReadyMessage(true)}
              >
                Continuar
                <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M4 10h12m-5-5 5 5-5 5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {showReadyMessage && (
                <p className="ready-message" role="status">
                  ¡Diseño listo! En la versión completa, el próximo paso será
                  pedir tu cotización.
                </p>
              )}
            </div>
          </aside>
        </div>

        <footer className="page-footer">
          <span>Hecho para dejar tu marca.</span>
          <span>EL MERCADER <span aria-hidden="true">·</span> BUENOS AIRES</span>
        </footer>
      </section>
    </main>
  );
}
