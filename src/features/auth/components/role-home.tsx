import { LogoutButton } from "./logout-button";

interface RoleHomeProps {
  title: string;
  description: string;
}

export function RoleHome({ title, description }: RoleHomeProps) {
  return (
    <main className="flex min-h-dvh flex-col bg-stone-100">
      <header className="flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
        <span className="text-sm font-semibold text-stone-900">
          El Mercader · Sellos
        </span>
        <LogoutButton />
      </header>

      <section className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-16">
        <h1 className="text-3xl font-semibold text-stone-900">{title}</h1>
        <p className="text-stone-600">{description}</p>

        <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-white p-8 text-sm text-stone-500">
          El tablero de esta sección se habilitará en la siguiente etapa.
        </div>
      </section>
    </main>
  );
}
