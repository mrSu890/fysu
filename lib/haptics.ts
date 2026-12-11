/* Légère vibration, quand l'appareil le permet (Android ; l'iPhone ne vibre pas depuis une page web). */
export function haptic(ms = 8) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") navigator.vibrate(ms)
  } catch {
    /* ignore */
  }
}
