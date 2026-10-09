import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MARKETPLACE_HABILITADO } from "@/lib/flags";

/** El registro de empresas fleteras depende del marketplace (dormido). Ver `lib/flags.ts`. */
export default function RegistroGerenteLayout({ children }: { children: ReactNode }) {
  if (!MARKETPLACE_HABILITADO) notFound();
  return children;
}
