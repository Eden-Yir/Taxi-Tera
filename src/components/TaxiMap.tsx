import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { AlertTriangle, Expand, LocateFixed, MapPin } from 'lucide-react';
import type { PlaceOrigin, RouteResponse, Terminal } from '../types/terminal';

interface TaxiMapProps {
  terminals: Terminal[];
  selectedTerminal: Terminal | null;
  onSelectTerminal: (terminal: Terminal) => void;
  origin: PlaceOrigin | null;
  route: RouteResponse | null;
  pickOriginMode: boolean;
  onTogglePickOriginMode: () => void;
  onMapSelectOrigin: (lat: number, lng: number) => void;
  theme: 'light' | 'dark';
}

function createTerminalIcon(selected: boolean): L.DivIcon {
  if (selected) {
    return L.divIcon({
      className: 'taxitera-pin',
      html: `<div style="width:32px;height:32px;border-radius:9999px;background:#f59e0b;border:3px solid #0f172a;box-shadow:0 6px 16px rgba(15,23,42,0.38);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:11px;color:#0f172a;font-family:sans-serif;">T</div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 16],
    });
  }

  return L.divIcon({
    className: 'taxitera-pin',
    html: `<div style="width:22px;height:22px;border-radius:9999px;background:#0f172a;border:2.5px solid #ffffff;box-shadow:0 3px 8px rgba(15,23,42,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:7px;height:7px;border-radius:9999px;background:#f59e0b;"></div></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

function createOriginIcon(): L.DivIcon {
  return L.divIcon({
    className: 'taxitera-pin',
    html: `<div style="width:26px;height:26px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(5,150,105,0.4);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;"></div></div>`,
    iconSize: [26, 26],
    iconAnchor: [13, 13],
  });
}

export const TaxiMap: React.FC<TaxiMapProps> = ({
  terminals,
  selectedTerminal,
  onSelectTerminal,
  origin,
  route,
  pickOriginMode,
  onTogglePickOriginMode,
  onMapSelectOrigin,
  theme,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const pickModeRef = useRef(pickOriginMode);
  const onSelectOriginRef = useRef(onMapSelectOrigin);
  const onSelectTerminalRef = useRef(onSelectTerminal);

  const [tileErrorCount, setTileErrorCount] = useState(0);

  pickModeRef.current = pickOriginMode;
  onSelectOriginRef.current = onMapSelectOrigin;
  onSelectTerminalRef.current = onSelectTerminal;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [9.012, 38.768],
      zoom: 12,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const tileUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    const tiles = L.tileLayer(tileUrl, {
      attribution: '&copy; OpenStreetMap contributors &copy; CARTO',
      maxZoom: 19,
    });

    tiles.on('tileerror', () => {
      setTileErrorCount((c) => c + 1);
    });
    tiles.on('tileload', () => {
      setTileErrorCount(0);
    });
    tiles.addTo(map);

    const group = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickModeRef.current) {
        onSelectOriginRef.current(e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;
    tileLayerRef.current = tiles;
    layerGroupRef.current = group;

    const observer = new ResizeObserver(() => {
      map.invalidateSize();
    });
    observer.observe(containerRef.current);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  // Swap map tile basemap cleanly when switching Light/Dark themes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextUrl =
      theme === 'dark'
        ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
        : 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png';

    if (tileLayerRef.current) {
      tileLayerRef.current.setUrl(nextUrl);
      setTileErrorCount(0);
    }
  }, [theme]);

  // Render terminal markers, origin marker, and route line
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();

    if (route && route.coordinates.length > 1) {
      if (route.isVerifiedRoadRoute) {
        L.polyline(route.coordinates, {
          color: theme === 'dark' ? '#f59e0b' : '#0f172a',
          weight: 5,
          opacity: 0.9,
          lineJoin: 'round',
        }).addTo(group);

        L.polyline(route.coordinates, {
          color: theme === 'dark' ? '#0f172a' : '#f59e0b',
          weight: 2,
          opacity: 0.95,
          dashArray: '8 8',
        }).addTo(group);
      } else {
        // Visually unmistakable straight-line reference (never pretends to be a road route)
        L.polyline(route.coordinates, {
          color: '#64748b',
          weight: 2.5,
          opacity: 0.85,
          dashArray: '6 8',
        }).addTo(group);
      }
    }

    terminals.forEach((terminal) => {
      const isSelected = selectedTerminal?.id === terminal.id;
      const marker = L.marker([terminal.lat, terminal.lng], {
        icon: createTerminalIcon(isSelected),
        zIndexOffset: isSelected ? 600 : 100,
      });

      marker.bindTooltip(`${terminal.name} (${terminal.subcity})`, {
        direction: 'top',
        offset: [0, isSelected ? -16 : -10],
      });

      marker.on('click', () => {
        if (!pickModeRef.current) {
          onSelectTerminalRef.current(terminal);
        }
      });

      marker.addTo(group);
    });

    if (origin) {
      L.marker([origin.lat, origin.lng], {
        icon: createOriginIcon(),
        zIndexOffset: 500,
      })
        .bindTooltip(`Start: ${origin.label}`, { direction: 'top', offset: [0, -12] })
        .addTo(group);
    }
  }, [terminals, selectedTerminal, origin, route, theme]);

  // Fit bounds cleanly when route or selected terminal changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (origin && selectedTerminal) {
      const bounds = L.latLngBounds([
        [origin.lat, origin.lng],
        [selectedTerminal.lat, selectedTerminal.lng],
      ]);
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 15, animate: true });
    } else if (selectedTerminal) {
      map.setView([selectedTerminal.lat, selectedTerminal.lng], 14, { animate: true });
    }
  }, [
    selectedTerminal?.id,
    selectedTerminal?.lat,
    selectedTerminal?.lng,
    origin?.lat,
    origin?.lng,
  ]);

  const handleFitAllTerminals = () => {
    const map = mapRef.current;
    if (!map) return;

    if (terminals.length > 0) {
      const bounds = L.latLngBounds(terminals.map((t) => [t.lat, t.lng] as [number, number]));
      map.fitBounds(bounds, { padding: [48, 48], maxZoom: 14, animate: true });
    } else {
      map.setView([9.012, 38.768], 12, { animate: true });
    }
  };

  const handleFocusSelected = () => {
    const map = mapRef.current;
    if (!map) return;
    if (origin && selectedTerminal) {
      map.fitBounds(
        L.latLngBounds([
          [origin.lat, origin.lng],
          [selectedTerminal.lat, selectedTerminal.lng],
        ]),
        { padding: [56, 56], maxZoom: 15, animate: true }
      );
    } else if (selectedTerminal) {
      map.setView([selectedTerminal.lat, selectedTerminal.lng], 14, { animate: true });
    } else {
      handleFitAllTerminals();
    }
  };

  return (
    <div className="relative w-full h-[360px] sm:h-[440px] lg:h-[520px] rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900">
      <div
        ref={containerRef}
        aria-label="Interactive map of Addis Ababa taxi terminals"
        className={`w-full h-full ${pickOriginMode ? 'cursor-crosshair' : ''}`}
      />

      {/* Top map toolbar */}
      <div className="absolute top-3.5 left-3.5 right-3.5 z-[400] flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl p-1 shadow-sm pointer-events-auto">
          <button
            type="button"
            onClick={onTogglePickOriginMode}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
              pickOriginMode
                ? 'bg-emerald-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            {pickOriginMode ? 'Click Map for Start...' : 'Pin Start on Map'}
          </button>

          <button
            type="button"
            onClick={handleFitAllTerminals}
            className="px-3 py-1.5 text-xs font-semibold rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer"
          >
            <Expand className="w-3.5 h-3.5" />
            Show All
          </button>
        </div>

        <button
          type="button"
          onClick={handleFocusSelected}
          title="Center on selected terminal or route"
          aria-label="Center map on selected terminal or route"
          className="p-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white transition-colors pointer-events-auto cursor-pointer"
        >
          <LocateFixed className="w-4 h-4" />
        </button>
      </div>

      {/* Tile unavailability fallback banner */}
      {tileErrorCount >= 3 && (
        <div
          role="status"
          className="absolute top-16 left-3.5 right-3.5 z-[400] bg-amber-50 dark:bg-amber-950/90 border border-amber-300 dark:border-amber-800 rounded-xl px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200 flex items-center gap-2 shadow-sm"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>
            Map background tiles could not be loaded right now. Terminal markers and coordinates remain active.
          </span>
        </div>
      )}

      {/* Map Legend */}
      <div className="absolute bottom-3.5 left-3.5 z-[400] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 shadow-sm flex flex-wrap items-center gap-3.5 text-xs text-slate-600 dark:text-slate-300">
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 border-2 border-slate-900 inline-block" />
          Selected Terminal
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-900 dark:bg-slate-700 ring-2 ring-amber-500/60 inline-block" />
          Terminal Hub
        </span>
        <span className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-600 inline-block" />
          Start Point
        </span>
      </div>
    </div>
  );
};
