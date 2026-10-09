import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { MARKETPLACE_HABILITADO } from "@/lib/flags";

/** "Viajes disponibles" es marketplace (primero en aceptar): dormido. Ver `lib/flags.ts`. */
export default function DisponiblesLayout({ children }: { children: ReactNode }) {
  if (!MARKETPLACE_HABILITADO) notFound();
  return children;
}
