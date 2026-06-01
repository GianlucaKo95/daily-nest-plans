import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig(({ mode }) => ({
  base: './',
  server: {
    host: "::",
    port: 8080,
    hmr: { overlay: false },
  },
  plugins: [
    react(),
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      useCredentials: true,
      devOptions: { enabled: false },
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/, /^\/\.well-known/],
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        importScripts: ["./sw-push.js"],
        // Cache Supabase API calls for offline fallback
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: "NetworkFirst",
            options: {
              cacheName: "supabase-cache",
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 },
              networkTimeoutSeconds: 10,
            },
          },
          {
            urlPattern: /^https:\/\/api\.open-meteo\.com\/.*/i,
            handler: "StaleWhileRevalidate",
            options: {
              cacheName: "weather-cache",
              expiration: { maxEntries: 5, maxAgeSeconds: 60 * 30 },
            },
          },
        ],
      },
      manifest: {
        name: "Familienplaner",
        short_name: "Familien",
        description: "Organisiert euer Familienleben gemeinsam",
        theme_color: "#2e9ab4",
        background_color: "#0f1a1c",
        display: "standalone",
        orientation: "portrait",
        start_url: "./",
        scope: "./",
        lang: "de",
        categories: ["lifestyle", "productivity"],
        icons: [
          {
            src: "./pwa-192x192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "./pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "./pwa-512x512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
          // Apple touch icon (iOS Homescreen)
          {
            src: "./pwa-192x192.png",
            sizes: "180x180",
            type: "image/png",
          },
        ],
      },
      // iOS specific meta tags injected into index.html
      includeAssets: ["favicon.ico", "pwa-192x192.png", "pwa-512x512.png"],
    }),
  ].filter(Boolean),
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
}));
