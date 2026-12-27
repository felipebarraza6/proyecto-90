// Mensaje que mostramos cuando el login falla. La API de Yggdra responde
// los rechazos del serializer como {"non_field_errors": ["..."]} (cuenta
// desactivada, sin asignación activa, bloqueo por intentos), y el límite por
// IP o correo como {"detail": "..."}. Antes solo se leían detail/error, así
// que todo rechazo se veía como "Credenciales inválidas".
const FALLBACK = "Credenciales inválidas";

export function loginErrorMessage(data: unknown): string {
  if (!data || typeof data !== "object") return FALLBACK;
  const record = data as Record<string, unknown>;
  for (const key of ["detail", "error", "non_field_errors", "email", "password"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value) && typeof value[0] === "string" && value[0].trim()) return value[0];
  }
  return FALLBACK;
}
