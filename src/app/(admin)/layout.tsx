import { Suspense } from "react";

import { UserRole } from "@/domain/users/backend/user-role";
import { requirePageRole } from "@/features/auth/backend/guards/require-page-role";

async function AdminGuard({ children }: { children: React.ReactNode }) {
  await requirePageRole([UserRole.ADMIN]);

  return <>{children}</>;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-stone-100" />}>
      <AdminGuard>{children}</AdminGuard>
    </Suspense>
  );
}
