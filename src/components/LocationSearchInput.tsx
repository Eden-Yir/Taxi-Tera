import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search, X } from 'lucide-react';
import { ADDIS_TERMINALS } from '../data/terminals';
import { geocodePlace } from '../services/api';
import type { PlaceOrigin } from '../types/terminal';

interface LocationSearchInputProps {
  id: string;
  label: string;
  placeholder: string;
  value: PlaceOrigin | null;
  onChange: (point: PlaceOrigin) => void;
  onUseCurrentLocation?: () => void;
  locating?: boolean;
}

const DEFAULT_ORIGIN_SUGGESTIONS: PlaceOrigin[] = ADDIS_TERMINALS.slice(0, 6).map((t) => ({
  id: t.id,
  label: t.name,
  sublabel: `${t.locality} · ${t.subcity}`,
  lat: t.lat,
  lng: t.lng,
}));

export const LocationSearchInput: React.FC<LocationSearchInputProps> = ({
  id,
  label,
  placeholder,
  value,
  onChange,
  onUseCurrentLocation,
  locating = false,
}) => {
  const [query, setQuery] = useState(value?.label ?? '');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lookupError, setLookupError] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<PlaceOrigin[]>(DEFAULT_ORIGIN_SUGGESTIONS);
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setQuery(value?.label ?? '');
  }, [value?.id, value?.label]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
        if (value) setQuery(value.label);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (!trimmed || trimmed === value?.label) {
      setSuggestions(DEFAULT_ORIGIN_SUGGESTIONS);
      setLookupError(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setLoading(true);
      setLookupError(null);
      try {
        const res = await geocodePlace(trimmed);
        setSuggestions(res.results);
        if (res.partialWarning) {
          setLookupError(res.partialWarning);
        }
      } catch (err) {
        setLookupError(
          err instanceof Error ? err.message : 'Place lookup failed. Showing terminal hubs.'
        );
        setSuggestions(DEFAULT_ORIGIN_SUGGESTIONS);
      } finally {
        setLoading(false);
      }
    }, 240);

    return () => window.clearTimeout(timer);
  }, [query, open, value?.label]);

  const handleSelect = (point: PlaceOrigin) => {
    onChange(point);
    setQuery(point.label);
    setOpen(false);
  };

  return (
    <div ref={wrapperRef} className="relative">
      <label
        htmlFor={id}
        className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <span
          aria-hidden="true"
          className="absolute left-3.5 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-2 ring-emerald-500/30 pointer-events-none"
        />
        <input
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          value={query}
          placeholder={placeholder}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
            }
          }}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          className="w-full h-11 pl-9 pr-20 text-sm text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-slate-900 dark:focus:border-amber-500 transition-colors"
        />
        <div className="absolute right-2 flex items-center gap-1">
          {query && open && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setSuggestions(DEFAULT_ORIGIN_SUGGESTIONS);
              }}
              aria-label={`Clear ${label}`}
              className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-white rounded-lg cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
          {onUseCurrentLocation && (
            <button
              type="button"
              onClick={onUseCurrentLocation}
              title="Use my GPS location"
              aria-label="Use current GPS location"
              className="p-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              {locating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Crosshair className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-lg overflow-hidden max-h-64 overflow-y-auto">
          <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5" />
              {loading ? 'Searching Addis Ababa...' : 'Select starting point'}
            </span>
          </div>

          {lookupError && (
            <div className="px-3 py-2 text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900">
              {lookupError}
            </div>
          )}

          {suggestions.length === 0 ? (
            <div className="px-3.5 py-4 text-xs text-slate-500 dark:text-slate-400">
              No matching places found in Addis Ababa. Try a nearby landmark or pin on map.
            </div>
          ) : (
            <ul
              id={`${id}-listbox`}
              role="listbox"
              aria-label={`${label} suggestions`}
              className="divide-y divide-slate-100 dark:divide-slate-800"
            >
              {suggestions.map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelect(item)}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors flex items-start gap-2.5 cursor-pointer"
                  >
                    <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {item.label}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {item.sublabel}
                      </div>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
