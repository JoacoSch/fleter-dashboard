import { redirect } from "next/navigation";

/** El registro del conductor es ahora una opción de la pestaña "Crear cuenta". */
export default function RegistroConductorPage() {
  redirect("/registro?tipo=conductor");
}
