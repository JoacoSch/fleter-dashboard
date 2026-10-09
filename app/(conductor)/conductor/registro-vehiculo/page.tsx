"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import VehiculoForm from "@/components/conductor/VehiculoForm";

export default function RegistroVehiculoPage() {
  const router = useRouter();
  const [toast, setToast] = useState<string | null>(null);

  function guardado(_: unknown, habiaFoto: boolean) {
    setToast(habiaFoto ? "Vehículo registrado (sin foto)" : "Vehículo registrado");
    setTimeout(() => router.push("/conductor/mis-vehiculos"), 1200);
  }

  return (
    <div className="page-medium">
      <div className="section-header">
        <div>
          <h2>Registrar vehículo</h2>
          <p>Con un vehículo podés confirmar los viajes que te asignan las PyMEs. Cargá las condiciones que cumple (frágil, refrigerado…) para que te asignen los que corresponden.</p>
        </div>
      </div>

      <div className="card card--form">
        <VehiculoForm onGuardado={guardado} textoGuardar="Registrar vehículo" />
      </div>

      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  );
}
