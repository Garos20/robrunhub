import { notFound } from "next/navigation";

// Esta ruta siempre devuelve 404: no tiene sentido validarla como navegación instantánea.
export const instant = false;

// Cualquier ruta desconocida dentro de /[locale] muestra el 404 traducido.
export default function CatchAllPage() {
  notFound();
}
