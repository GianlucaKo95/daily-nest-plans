/**
 * Weather from Open-Meteo (free, no API key needed) for the place chosen on a
 * wall display or else the position of the device. Refreshed every half hour.
 */
import { useCallback, useState } from "react";
import { useWall } from "@/lib/wall";
import { useVisiblePolling } from "./useVisiblePolling";

export interface WeatherHour { time: string; temperature: number; weatherCode: number; rain: number; isDay: boolean }

export interface WeatherData {
  temperature: number;       // °C
  weatherCode: number;       // WMO weather code
  city: string | null;
  isDay: boolean;
  min: number;
  max: number;
  hours: WeatherHour[];      // from midnight on, two days, local time
  fetchedAt: string;         // ISO string
}

const CACHE_KEY = "family-planner-weather-2";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const FORGET_MS = 6 * 60 * 60 * 1000; // older than this is no weather any more

/** WMO weather code in words. */
export function getWeatherInfo(code: number): string {
  if (code === 0) return "Klar";
  if (code <= 2) return "Teilweise bewölkt";
  if (code === 3) return "Bewölkt";
  if (code <= 49) return "Neblig";
  if (code <= 57) return "Nieselregen";
  if (code <= 67) return "Regen";
  if (code <= 77) return "Schnee";
  if (code <= 82) return "Regenschauer";
  if (code <= 86) return "Schneeschauer";
  return "Gewitter";
}

// ── Reverse geocode via Nominatim ─────────────────────────────────────────
async function getCity(lat: number, lon: number): Promise<string | null> {
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json&zoom=10`,
      { headers: { "Accept-Language": "de" } }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data.address?.city || data.address?.town || data.address?.village || null;
  } catch {
    return null;
  }
}

async function fetchWeather(lat: number, lon: number, name?: string): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day`
    + "&hourly=temperature_2m,weather_code,precipitation_probability,is_day&daily=temperature_2m_min,temperature_2m_max&forecast_days=2&timezone=auto";
  const res = await fetch(url);
  if (!res.ok) throw new Error("Open-Meteo request failed");
  const { current, hourly, daily } = await res.json();
  return {
    temperature: Math.round(current.temperature_2m),
    weatherCode: current.weather_code,
    city: name ?? await getCity(lat, lon),
    isDay: current.is_day === 1,
    min: Math.round(daily.temperature_2m_min[0]),
    max: Math.round(daily.temperature_2m_max[0]),
    hours: (hourly.time as string[]).map((time, i) => ({
      time, temperature: Math.round(hourly.temperature_2m[i]), weatherCode: hourly.weather_code[i],
      rain: hourly.precipitation_probability[i] ?? 0, isDay: hourly.is_day[i] === 1,
    })),
    fetchedAt: new Date().toISOString(),
  };
}

export interface FoundPlace { name: string; region?: string; lat: number; lng: number }

export async function findPlaces(query: string): Promise<FoundPlace[]> {
  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=de&format=json`);
  if (!res.ok) throw new Error("Open-Meteo request failed");
  const { results = [] } = await res.json();
  return (results as { name: string; admin1?: string; latitude: number; longitude: number }[])
    .map((r) => ({ name: r.name, region: r.admin1, lat: r.latitude, lng: r.longitude }));
}

const position = () => new Promise<GeolocationPosition>((resolve, reject) =>
  navigator.geolocation
    ? navigator.geolocation.getCurrentPosition(resolve, reject, { maximumAge: 600_000, timeout: 8000 })
    : reject(new Error("no position")));

const age = (w: WeatherData) => Date.now() - new Date(w.fetchedAt).getTime();

function readCache(): WeatherData | null {
  try {
    const cached: WeatherData | null = JSON.parse(localStorage.getItem(CACHE_KEY) ?? "null");
    return cached && age(cached) < FORGET_MS ? cached : null;
  } catch {
    return null;
  }
}

export function useWeather() {
  const place = useWall()?.place;
  const [weather, setWeather] = useState(readCache);

  const load = useCallback(async () => {
    const cached = readCache();
    if (cached && age(cached) < CACHE_TTL_MS && (!place || cached.city === place.name)) return setWeather(cached);
    try {
      const { lat, lng } = place ?? await position().then((p) => ({ lat: p.coords.latitude, lng: p.coords.longitude }));
      const next = await fetchWeather(lat, lng, place?.name);
      localStorage.setItem(CACHE_KEY, JSON.stringify(next));
      setWeather(next);
    } catch {
      setWeather(cached); // no position or no connection
    }
  }, [place]);
  useVisiblePolling(load, 10 * 60_000, true);

  return { weather };
}
