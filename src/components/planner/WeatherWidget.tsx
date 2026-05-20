/**
 * WeatherWidget — compact inline weather strip for the Dashboard header.
 * Shows: emoji, temperature, city name. Skeleton while loading.
 */

import { useWeather, getWeatherInfo } from "@/hooks/useWeather";
import { MapPin, Loader2 } from "lucide-react";

export function WeatherWidget() {
  const { status, weather } = useWeather();

  // Don't render anything if denied or unsupported — no clutter
  if (status === "denied" || status === "error") return null;

  if (status === "idle" || status === "loading") {
    return (
      <div className="flex items-center gap-1.5 text-sm text-muted-foreground animate-pulse">
        <Loader2 className="h-3.5 w-3.5 animate-spin" />
        <span className="hidden sm:inline">Wetter…</span>
      </div>
    );
  }

  if (!weather) return null;

  const { emoji, label } = getWeatherInfo(weather.weatherCode, weather.isDay);

  return (
    <div
      className="flex items-center gap-1.5 text-sm text-foreground/80 bg-muted/60 rounded-xl px-3 py-1.5 select-none"
      title={`${label} · Zuletzt aktualisiert: ${new Date(weather.fetchedAt).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })}`}
    >
      <span className="text-base leading-none">{emoji}</span>
      <span className="font-semibold">{weather.temperature}°C</span>
      {weather.city && (
        <>
          <MapPin className="h-3 w-3 text-muted-foreground shrink-0" />
          <span className="text-muted-foreground truncate max-w-[120px]">{weather.city}</span>
        </>
      )}
    </div>
  );
}