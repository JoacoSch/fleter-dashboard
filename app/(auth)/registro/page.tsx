import Acceso from "@/components/acceso/Acceso";

/** `/registro?tipo=conductor` abre la pestaña con "Soy conductor" elegido. */
export default async function RegistroPage({ searchParams }: { searchParams: Promise<{ tipo?: string }> }) {
  const { tipo } = await searchParams;
  return <Acceso modoInicial="registro" perfilInicial={tipo === "conductor" ? "conductor" : "pyme"} />;
}
