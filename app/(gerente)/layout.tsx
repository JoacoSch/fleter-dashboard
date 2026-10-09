import type { ReactNode } from "react";
import { EmpresaProvider } from "@/hooks/useEmpresa";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth-server";
import { MARKETPLACE_HABILITADO } from "@/lib/flags";
import GerenteShell from "@/components/shells/GerenteShell";

export default async function GerenteLayout({ children }: { children: ReactNode }) {
  // Panel de empresa fletera: marketplace dormido (ver `lib/flags.ts`).
  if (!MARKETPLACE_HABILITADO) notFound();
  const user = await requireRole("GERENTE");

  return (
    <EmpresaProvider>
      <GerenteShell user={user}>{children}</GerenteShell>
    </EmpresaProvider>
  );
}
