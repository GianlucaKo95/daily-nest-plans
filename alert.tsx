import { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, X, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export interface LocationResult {
  displayName: string;  // full formatted address
  shortName: string;    // POI name or short address
  lat: number;
  lng: number;
}

interface LocationAutocompleteProps {
  value?: string;
  onChange: (location: string, result?: LocationResult) => void;
  placeholder?: string;
  className?: string;
}

// Nominatim rate-limit: max 1 request/second
let lastRequestTime = 0;
const MIN_INTERVAL_MS = 1000;

async function searchNominatim(query: string): Promise<LocationResult[]> {
  const now = Date.now();
  const wait = MIN_INTERVAL_MS - (now - lastRequestTime);
  if (wait > 0) await new Promise((r) => setTimeout(r, wait));
  lastRequestTime = Date.now();

  const params = new URLSearchParams({
    q:              query,
    format:         "json",
    addressdetails: "1",
    limit:          "6",
    "accept-language": "de",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    { headers: { "User-Agent": "DailyNestFamilyPlanner/1.0" } }
  );

  if (!res.ok) return [];

  const data = await res.json();

  return (data as NominatimResult[]).map((item) => {
    // Build a short readable name: POI name or house + street
    const a = item.address ?? {};
    const shortName =
      item.name ||
      a.amenity ||
      a.shop ||
      a.leisure ||
      a.tourism ||
      [a.road, a.house_number].filter(Boolean).join(" ") ||
      item.display_name.split(",")[0];

    return {
      displayName: item.display_name,
      shortName:   shortName.trim(),
      lat:         parseFloat(item.lat),
      lng:         parseFloat(item.lon),
    };
  });
}

interface NominatimResult {
  place_id:     number;
  display_name: string;
  lat:          string;
  lon:          string;
  name?:        string;
  address?: {
    amenity?:      string;
    shop?:         string;
    leisure?:      string;
    tourism?:      string;
    road?:         string;
    house_number?: string;
    city?:         string;
    town?:         string;
    village?:      string;
    postcode?:     string;
    country?:      string;
  };
}

export function LocationAutocomplete({
  value = "",
  onChange,
  placeholder = "Ort oder Adresse suchen…",
  className,
}: LocationAutocompleteProps) {
  const [inputValue,   setInputValue]   = useState(value);
  const [suggestions,  setSuggestions]  = useState<LocationResult[]>([]);
  const [isLoading,    setIsLoading]    = useState(false);
  const [isOpen,       setIsOpen]       = useState(false);
  const [activeIndex,  setActiveIndex]  = useState(-1);
  const debounceTimer  = useRef<ReturnType<typeof setTimeout>>();
  const containerRef   = useRef<HTMLDivElement>(null);

  // Sync external value
  useEffect(() => { setInputValue(value); }, [value]);

  // Close on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const search = useCallback(async (query: string) => {
    if (query.length < 3) { setSuggestions([]); setIsOpen(false); return; }
    setIsLoading(true);
    try {
      const results = await searchNominatim(query);
      setSuggestions(results);
      setIsOpen(results.length > 0);
      setActiveIndex(-1);
    } catch {
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setInputValue(val);
    onChange(val, undefined); // update with text only while typing

    clearTimeout(debounceTimer.current);
    debounceTimer.current = setTimeout(() => search(val), 400);
  };

  const handleSelect = (result: LocationResult) => {
    const label = result.shortName || result.displayName;
    setInputValue(label);
    setSuggestions([]);
    setIsOpen(false);
    onChange(label, result);
  };

  const handleClear = () => {
    setInputValue("");
    setSuggestions([]);
    setIsOpen(false);
    onChange("", undefined);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(i + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <div className="relative flex items-center">
        <MapPin className="absolute left-3 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          value={inputValue}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          onFocus={() => suggestions.length > 0 && setIsOpen(true)}
          placeholder={placeholder}
          className="pl-9 pr-8"
          autoComplete="off"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {isLoading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
          {inputValue && !isLoading && (
            <button
              type="button"
              onClick={handleClear}
              className="text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Suggestions dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-1 bg-popover border rounded-lg shadow-lg overflow-hidden">
          {suggestions.map((result, idx) => (
            <button
              key={idx}
              type="button"
              className={cn(
                "w-full text-left px-3 py-2.5 flex items-start gap-2.5 hover:bg-accent transition-colors",
                activeIndex === idx && "bg-accent"
              )}
              onMouseDown={(e) => {
                e.preventDefault(); // prevent input blur before click
                handleSelect(result);
              }}
            >
              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">
                  {result.shortName}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {result.displayName}
                </div>
              </div>
            </button>
          ))}
          <div className="px-3 py-1.5 border-t bg-muted/30">
            <span className="text-[10px] text-muted-foreground">
              © OpenStreetMap-Mitwirkende
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
