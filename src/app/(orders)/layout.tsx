import { Suspense } from "react";

import { UserRole } from "@/domain/users/backend/user-role";
import { requirePageRole } from "@/features/auth/backend/guards/require-page-role";

async function OrdersGuard({ children }: { children: React.ReactNode }) {
  await requirePageRole([UserRole.ALLY_POINT]);

  return <>{children}</>;
}

export default function OrdersLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-stone-100" />}>
      <OrdersGuard>{children}</OrdersGuard>
    </Suspense>
  );
}
