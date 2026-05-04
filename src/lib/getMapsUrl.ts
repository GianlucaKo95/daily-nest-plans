/**
 * Returns a universal Maps deep-link that opens the native Maps app on the device.
 *
 * - iOS/macOS Safari  → apple.com/maps → öffnet Apple Maps
 * - Android Chrome    → maps.google.com → öffnet Google Maps App
 * - Desktop Browser   → maps.google.com im Browser
 *
 * Mit Koordinaten: navigiert direkt zum Pin.
 * Ohne Koordinaten:  Textsuche (funktioniert für POI-Namen wie "IKEA Frankfurt").
 */
export function getMapsUrl(
  location: string,
  lat?: number,
  lng?: number
): string {
  const isApple =
    typeof navigator !== "undefined" &&
    /iP(hone|ad|od)|Mac/.test(navigator.userAgent) &&
    "ontouchend" in document;

  if (isApple) {
    // Apple Maps deep-link
    if (lat !== undefined && lng !== undefined) {
      return `https://maps.apple.com/?ll=${lat},${lng}&q=${encodeURIComponent(location)}&dirflg=d`;
    }
    return `https://maps.apple.com/?q=${encodeURIComponent(location)}&dirflg=d`;
  }

  // Google Maps — works on Android (opens app) and desktop (opens browser)
  if (lat !== undefined && lng !== undefined) {
    return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`;
}
