import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Compass,
  Loader2,
  MapPin,
  Moon,
  Navigation,
  RefreshCw,
  Route,
  Search,
  Sun,
  X,
} from 'lucide-react';
import { CORRIDOR_OPTIONS, SUBCITY_OPTIONS } from '../data/terminals';
import type { PlaceOrigin, RouteResponse, Terminal } from '../types/terminal';
import { LocationSearchInput } from './LocationSearchInput';
import { TaxiMap } from './TaxiMap';

interface TerminalDiscoveryPageProps {
  terminals: Terminal[];
  totalTerminalCount: number;
  loadingTerminals: boolean;
  terminalsError: string | null;
  onRetryTerminals: () => void;
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  subcityFilter: string;
  onSubcityFilterChange: (subcity: string) => void;
  corridorFilter: string;
  onCorridorFilterChange: (corridor: string) => void;
  onCommitSearch: () => void;
  onResetFilters: () => void;
  selectedTerminal: Terminal | null;
  onSelectTerminal: (terminal: Terminal) => void;
  allTerminalsForLookup: Terminal[];
  origin: PlaceOrigin | null;
  onChangeOrigin: (point: PlaceOrigin | null) => void;
  onUseCurrentLocation: () => void;
  locating: boolean;
  pickOriginMode: boolean;
  onTogglePickOriginMode: () => void;
  onMapSelectOrigin: (lat: number, lng: number) => void;
  route: RouteResponse | null;
  routeLoading: boolean;
  routeError: string | null;
  onRetryRoute: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const TerminalDiscoveryPage: React.FC<TerminalDiscoveryPageProps> = ({
  terminals,
  totalTerminalCount,
  loadingTerminals,
  terminalsError,
  onRetryTerminals,
  searchQuery,
  onSearchQueryChange,
  subcityFilter,
  onSubcityFilterChange,
  corridorFilter,
  onCorridorFilterChange,
  onCommitSearch,
  onResetFilters,
  selectedTerminal,
  onSelectTerminal,
  allTerminalsForLookup,
  origin,
  onChangeOrigin,
  onUseCurrentLocation,
  locating,
  pickOriginMode,
  onTogglePickOriginMode,
  onMapSelectOrigin,
  route,
  routeLoading,
  routeError,
  onRetryRoute,
  theme,
  onToggleTheme,
}) => {
  const hasActiveFilters =
    searchQuery.trim().length > 0 || subcityFilter !== 'all' || corridorFilter !== 'all';

  const nearbyTerminals = selectedTerminal
    ? selectedTerminal.nearbyTerminalIds
        .map((id) => allTerminalsForLookup.find((t) => t.id === id))
        .filter((t): t is Terminal => Boolean(t))
    : [];

  return (
    <section className="py-8 sm:py-10 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Workspace Utility Bar: Scope & Theme Switch */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="text-xs text-slate-600 dark:text-slate-400 font-medium">
            Addis Ababa Terminal Directory ·{' '}
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
              {terminals.length}
            </span>{' '}
            of{' '}
            <span className="font-mono tabular-nums text-slate-900 dark:text-slate-200">
              {totalTerminalCount}
            </span>{' '}
            hubs shown
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-slate-400 dark:hover:border-slate-600 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer transition-colors"
          >
            {theme === 'dark' ? (
              <Sun className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <Moon className="w-3.5 h-3.5 text-slate-600" />
            )}
            {theme === 'dark' ? 'Light Theme' : 'Dark Theme'}
          </button>
        </div>

        {/* Hero Intro + Search & Filters */}
        <div className="space-y-5">
          <div className="max-w-3xl space-y-2">
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance leading-[1.1]"
              style={{ fontSize: 'clamp(1.95rem, 3.2vw, 2.85rem)' }}
            >
              Discover Addis Ababa taxi terminals and plan your route.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Search shared taxi hubs across Addis Ababa subcities, inspect verified OpenStreetMap coordinates, and check road routes from your starting point.
            </p>
          </div>

          {/* Search & Filter Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onCommitSearch();
            }}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-5">
              <label
                htmlFor="terminal-search-input"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Search terminal, neighborhood, or alias
              </label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="terminal-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchQueryChange(e.target.value)}
                  placeholder="e.g. Meskel Square, 6 Kilo, Merkato, Bole..."
                  className="w-full h-11 pl-10 pr-9 text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:bg-white dark:focus:bg-slate-800 focus:border-slate-900 dark:focus:border-amber-500 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => onSearchQueryChange('')}
                    aria-label="Clear terminal search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="subcity-filter"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Subcity
              </label>
              <select
                id="subcity-filter"
                value={subcityFilter}
                onChange={(e) => onSubcityFilterChange(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-slate-900 dark:focus:border-amber-500"
              >
                <option value="all">All Subcities</option>
                {SUBCITY_OPTIONS.map((sc) => (
                  <option key={sc} value={sc}>
                    {sc}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="corridor-filter"
                className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
              >
                Corridor
              </label>
              <select
                id="corridor-filter"
                value={corridorFilter}
                onChange={(e) => onCorridorFilterChange(e.target.value)}
                className="w-full h-11 px-3 text-sm bg-slate-50 dark:bg-slate-800/80 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-slate-900 dark:focus:border-amber-500"
              >
                <option value="all">All Corridors</option>
                {CORRIDOR_OPTIONS.map((cor) => (
                  <option key={cor} value={cor}>
                    {cor}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2 flex items-center gap-2">
              <button
                type="submit"
                className="flex-1 h-11 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
              >
                Search
              </button>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  title="Reset search and filters"
                  className="h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Main 2-Column Workspace: Terminal List on Left, Map + Selected Terminal / Route on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Terminal Discovery List */}
          <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Addis Ababa Terminals
              </h2>
              <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                {terminals.length} listed
              </span>
            </div>

            {loadingTerminals ? (
              <div className="p-5 space-y-3" aria-busy="true" aria-label="Loading terminals">
                {[1, 2, 3, 4].map((n) => (
                  <div
                    key={n}
                    className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
                  />
                ))}
              </div>
            ) : terminalsError ? (
              <div className="p-6 text-center space-y-3" role="alert">
                <AlertCircle className="w-7 h-7 text-rose-600 dark:text-rose-400 mx-auto" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Could not load terminal directory
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {terminalsError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onRetryTerminals}
                  className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Retry
                </button>
              </div>
            ) : terminals.length === 0 ? (
              <div className="p-8 text-center space-y-3">
                <Compass className="w-7 h-7 text-slate-400 mx-auto" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    No matching terminals found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Try another spelling (e.g. Piassa, Mercato, 6 Kilo) or clear your subcity and corridor filters.
                  </p>
                </div>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={onResetFilters}
                    className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold cursor-pointer"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            ) : (
              <ul
                role="listbox"
                aria-label="Addis Ababa taxi terminals"
                className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[680px] lg:max-h-[820px] overflow-y-auto"
              >
                {terminals.map((terminal) => {
                  const selected = selectedTerminal?.id === terminal.id;
                  return (
                    <li key={terminal.id}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={selected}
                        onClick={() => onSelectTerminal(terminal)}
                        className={`w-full px-5 py-4 text-left transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                          selected
                            ? 'bg-slate-900 text-white dark:bg-slate-800'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="font-display text-sm font-bold">
                              {terminal.name}
                            </span>
                            {terminal.amharicName && (
                              <span
                                className={`text-xs ${
                                  selected
                                    ? 'text-slate-300'
                                    : 'text-slate-500 dark:text-slate-400'
                                }`}
                              >
                                {terminal.amharicName}
                              </span>
                            )}
                          </div>

                          <div
                            className={`text-xs ${
                              selected
                                ? 'text-slate-300'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {terminal.subcity} Subcity · {terminal.corridor} Corridor
                          </div>

                          <p
                            className={`text-xs line-clamp-2 ${
                              selected
                                ? 'text-slate-200'
                                : 'text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {terminal.documentedNotes}
                          </p>
                        </div>

                        <div className="text-right shrink-0">
                          <div
                            className={`font-mono tabular-nums text-[11px] ${
                              selected
                                ? 'text-amber-400'
                                : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {terminal.lat.toFixed(4)}, {terminal.lng.toFixed(4)}
                          </div>
                          <div
                            className={`text-[11px] mt-1 font-medium ${
                              selected
                                ? 'text-emerald-300'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            OSM coords
                          </div>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Right Column: Interactive Map + Selected Terminal Details & Route Navigation */}
          <div className="lg:col-span-7 space-y-6">
            <TaxiMap
              terminals={terminals}
              selectedTerminal={selectedTerminal}
              onSelectTerminal={onSelectTerminal}
              origin={origin}
              route={route}
              pickOriginMode={pickOriginMode}
              onTogglePickOriginMode={onTogglePickOriginMode}
              onMapSelectOrigin={onMapSelectOrigin}
              theme={theme}
            />

            {/* Selected Terminal Details & Route Planner */}
            {selectedTerminal ? (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6 space-y-6">
                {/* Terminal Identity Header */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                  <div className="space-y-1">
                    <div className="text-xs font-medium text-amber-700 dark:text-amber-400">
                      {selectedTerminal.subcity} Subcity · {selectedTerminal.corridor} Corridor
                    </div>
                    <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                      {selectedTerminal.name}
                      {selectedTerminal.amharicName ? ` (${selectedTerminal.amharicName})` : ''}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      {selectedTerminal.locality}
                    </p>
                  </div>

                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Coordinates ({selectedTerminal.coordinateSource})
                    </div>
                    <div className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                      {selectedTerminal.lat.toFixed(5)}, {selectedTerminal.lng.toFixed(5)}
                    </div>
                  </div>
                </div>

                {/* Transparent Field Verification & Missing Data Handling */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-0.5">
                      Street / Stall Location
                    </div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedTerminal.streetAddress ?? 'Not yet verified (field survey pending)'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-0.5">
                      Operating Hours
                    </div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedTerminal.operatingHours ?? 'Unverified — pending field survey'}
                    </div>
                  </div>
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-0.5">
                      Regulated Tariff Note
                    </div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedTerminal.fareNote ?? 'Unverified — varies by sub-corridor'}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{selectedTerminal.verificationNote}</span>
                </div>

                {/* Nearby Corridor Hubs */}
                {nearbyTerminals.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Nearby corridor hubs in dataset
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {nearbyTerminals.map((hub) => (
                        <button
                          key={hub.id}
                          type="button"
                          onClick={() => onSelectTerminal(hub)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:border-slate-900 dark:hover:border-amber-500 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                        >
                          <MapPin className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                          {hub.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Navigation / Route to Terminal */}
                <div className="pt-5 border-t border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Navigation className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      Route to {selectedTerminal.name}
                    </h3>
                    {origin && (
                      <button
                        type="button"
                        onClick={() => onChangeOrigin(null)}
                        className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                      >
                        Clear start point
                      </button>
                    )}
                  </div>

                  <LocationSearchInput
                    id="origin-search-input"
                    label="Starting location (or click 'Pin Start on Map' above)"
                    placeholder="Search neighborhood, hub, or use GPS..."
                    value={origin}
                    onChange={(pt) => onChangeOrigin(pt)}
                    onUseCurrentLocation={onUseCurrentLocation}
                    locating={locating}
                  />

                  {routeLoading ? (
                    <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <Loader2 className="w-4 h-4 animate-spin text-amber-600" />
                      Calculating street route via routing service...
                    </div>
                  ) : routeError ? (
                    <div
                      role="alert"
                      className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-700 dark:text-rose-300"
                    >
                      <span>{routeError}</span>
                      <button
                        type="button"
                        onClick={onRetryRoute}
                        className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold shrink-0 cursor-pointer"
                      >
                        Retry
                      </button>
                    </div>
                  ) : route ? (
                    <div
                      className={`p-4 rounded-xl border space-y-2 ${
                        route.isVerifiedRoadRoute
                          ? 'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700'
                          : 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
                          <Route className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                          <span className="font-mono tabular-nums">
                            {route.distanceKm.toFixed(2)} km
                          </span>
                          {route.durationMin !== null && (
                            <span className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
                              · ~{route.durationMin} min drive
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-medium ${
                            route.isVerifiedRoadRoute
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-800 dark:text-amber-300'
                          }`}
                        >
                          {route.isVerifiedRoadRoute
                            ? `Street route (${route.provider.toUpperCase()})`
                            : 'Straight-line distance only (unverified)'}
                        </span>
                      </div>

                      {route.warning ? (
                        <p className="text-xs text-amber-800 dark:text-amber-200">
                          {route.warning}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Travel time reflects OSM road geometry without live Addis Ababa traffic or minibus boarding wait times.
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Choose a starting landmark, use GPS, or pin a point on the map to view distance and road directions to {selectedTerminal.name}.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 text-center text-sm text-slate-500 dark:text-slate-400">
                Select any terminal from the list or map to inspect its details and route directions.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
