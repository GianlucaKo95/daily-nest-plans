/** Behind Home Assistant ingress the app lives under /api/hassio_ingress/<token>/. */
export const basename =
  window.location.pathname.match(/^\/api\/hassio_ingress\/[^/]+/)?.[0] ?? "/";
