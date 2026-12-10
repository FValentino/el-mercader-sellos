import { Suspense } from "react";

import { UserRole } from "@/domain/users/backend/user-role";
import { requirePageRole } from "@/features/auth/backend/guards/require-page-role";

async function WorkshopGuard({ children }: { children: React.ReactNode }) {
  await requirePageRole([UserRole.WORKSHOP_OPERATOR]);

  return <>{children}</>;
}

export default function WorkshopLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<main className="min-h-dvh bg-stone-100" />}>
      <WorkshopGuard>{children}</WorkshopGuard>
    </Suspense>
  );
}
