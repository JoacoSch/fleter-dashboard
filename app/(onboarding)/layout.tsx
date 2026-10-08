import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth-server";

/** Pantalla para el CLIENTE huérfano. Si ya tiene PyME, vuelve al panel. */
export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("CLIENTE");
  if (user.organizacion) redirect("/panel");
  return <>{children}</>;
}
