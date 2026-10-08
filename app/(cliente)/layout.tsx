import type { ReactNode } from "react";
import { PeriodoProvider } from "@/hooks/usePeriodo";
import { requirePyme } from "@/lib/auth-server";
import ClienteShell from "@/components/shells/ClienteShell";

export default async function ClienteLayout({ children }: { children: ReactNode }) {
  const user = await requirePyme();

  return (
    <PeriodoProvider>
      <ClienteShell user={user}>{children}</ClienteShell>
    </PeriodoProvider>
  );
}
