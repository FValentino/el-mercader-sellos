import type { ReactNode } from "react";

interface AuthLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

export function AuthLayout({ title, description, children }: AuthLayoutProps) {
  return (
    <main className="flex min-h-dvh flex-col bg-stone-100 lg:grid lg:grid-cols-2">
      <section className="relative hidden flex-col justify-between bg-stone-900 p-12 text-stone-100 lg:flex">
        <span className="text-sm font-semibold tracking-wide text-stone-300">
          El Mercader · Sellos
        </span>

        <div className="max-w-sm">
          <h1 className="text-4xl font-semibold leading-tight">
            Trazabilidad de sellos, de principio a fin.
          </h1>
          <p className="mt-4 text-stone-300">
            Pedidos, aprobaciones y producción en un solo lugar para el taller y
            sus aliados.
          </p>
        </div>

        <span className="text-xs text-stone-500">
          Acceso restringido al personal autorizado.
        </span>
      </section>

      <section className="flex flex-1 items-center justify-center p-6 sm:p-10">
        <div className="w-full max-w-sm">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-stone-900">{title}</h2>
            <p className="mt-2 text-sm text-stone-600">{description}</p>
          </div>

          {children}
        </div>
      </section>
    </main>
  );
}
