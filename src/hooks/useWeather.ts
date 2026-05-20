/**
 * useWeather
 *
 * Fetches current weather from Open-Meteo (free, no API key needed).
 * Uses browser Geolocation API for coordinates.
 * Caches result in localStorage for 30 minutes to avoid excessive requests.
 */

import { useState, useEffect } from "react";

export interface WeatherData {
  temperature: number;       // °C
  weatherCode: number;       // WMO weather code
  city: string | null;
  isDay: boolean;
  fetchedAt: string;         // ISO string
}

export type WeatherStatus = "idle" | "loading" | "ready" | "error" | "denied";

const CACHE_KEY = "family-planner-weather";
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes

// ── WMO Weather codes → label + emoji ────────────────────────────────────
export function getWeatherInfo(code: number, isDay: boolean): { label: string; emoji: string } {
  if (code === 0)              return { label: "Klar",            emoji: isDay ? "☀️" : "🌙" };
  if (code <= 2)               return { label: "Teilweise bewölkt", emoji: isDay ? "⛅" : "☁️" };
  if (code === 3)              return { label: "Bewölkt",          emoji: "☁️" };
  if (code <= 49)              return { label: "Nebelig",          emoji: "🌫️" };
  if (code <= 55)              return { label: "Nieselregen",      emoji: "🌦️" };
  if (code <= 65)              return { label: "Regen",            emoji: "🌧️" };
  if (code <= 75)              return { label: "Schnee",           emoji: "❄️" };
  if (code <= 82)              return { label: "Regenschauer",     emoji: "🌦️" };
  if (code <= 86)              return { label: "Schneeschauer",    emoji: "🌨️" };
  if (code <= 99)              return { label: "Gewitter",         emoji: "⛈️" };
  return                              { label: "Unbekannt",        emoji: "🌡️" };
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

// ── Fetch weather from Open-Meteo ─────────────────────────────────────────
async function fetchWeather(lat: number, lon: number): Promise<WeatherData> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,is_day&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error("Open-Meteo request failed");
  const data = await res.json();
  const city = await getCity(lat, lon);
  return {
    temperature: Math.round(data.current.temperature_2m),
    weatherCode: data.current.weather_code,
    city,
    isDay: data.current.is_day === 1,
    fetchedAt: new Date().toISOString(),
  };
}

export function useWeather() {
  const [status, setStatus] = useState<WeatherStatus>("idle");
  const [weather, setWeather] = useState<WeatherData | null>(null);

  useEffect(() => {
    // Check cache first
    try {
      const cached = localStorage.getItem(CACHE_KEY);
      if (cached) {
        const parsed: WeatherData = JSON.parse(cached);
        const age = Date.now() - new Date(parsed.fetchedAt).getTime();
        if (age < CACHE_TTL_MS) {
          setWeather(parsed);
          setStatus("ready");
          return; // use cache, don't request GPS
        }
      }
    } catch { /* ignore */ }

    // Request location
    if (!navigator.geolocation) {
      setStatus("error");
      return;
    }

    setStatus("loading");

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const data = await fetchWeather(pos.coords.latitude, pos.coords.longitude);
          localStorage.setItem(CACHE_KEY, JSON.stringify(data));
          setWeather(data);
          setStatus("ready");
        } catch {
          setStatus("error");
        }
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? "denied" : "error");
      },
      { maximumAge: 600000, timeout: 8000 }
    );
  }, []);

  return { status, weather };
}
