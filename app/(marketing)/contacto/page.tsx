import { redirect } from "next/navigation";

/** El contacto vive en la landing; esta ruta queda para links viejos. */
export default function ContactoPage() {
  redirect("/#contacto");
}
