import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-stone-100 px-6 py-16">
      <section
        className="w-full max-w-lg rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-sm"
        aria-labelledby="forbidden-title"
      >
        <p className="text-sm font-semibold tracking-wide text-stone-500">
          Error 403
        </p>
        <h1
          id="forbidden-title"
          className="mt-3 text-2xl font-semibold text-stone-900"
        >
          No tiene permiso para acceder a esta página
        </h1>
        <p className="mt-4 text-sm leading-6 text-stone-600">
          Su cuenta no tiene los permisos necesarios para ver este contenido. Si
          considera que se trata de un error, comuníquese con un administrador.
        </p>
        <div className="mt-8">
          <Link
            href="/"
            className="inline-flex items-center justify-center rounded-lg bg-stone-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
          >
            Ir al inicio
          </Link>
        </div>
      </section>
    </main>
  );
}
