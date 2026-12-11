/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { Toaster, toast } from 'sonner';
import { AboutPage } from './components/AboutPage';
import { AuthModal } from './components/AuthModal';
import { CorridorsPage } from './components/CorridorsPage';
import { Footer } from './components/Footer';
import { Navbar, type AppPage } from './components/Navbar';
import { SearchHistoryPage } from './components/SearchHistoryPage';
import { TerminalDiscoveryPage } from './components/TerminalDiscoveryPage';
import { ADDIS_TERMINALS } from './data/terminals';
import {
  clearServerHistory,
  deleteServerHistoryItem,
  fetchRoute,
  fetchServerHistory,
  fetchTerminals,
  loginAccount,
  logoutAccount,
  registerAccount,
  reverseGeocode,
  saveServerHistory,
} from './services/api';
import type {
  AuthUser,
  CorridorDirection,
  PlaceOrigin,
  RouteResponse,
  SearchHistoryEntry,
  Terminal,
} from './types/terminal';

const THEME_STORAGE_KEY = 'taxitera_theme_v1';
const GUEST_HISTORY_KEY = 'taxitera_guest_search_history_v1';

function readInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'dark' || saved === 'light') return saved;
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) return 'dark';
  } catch {
    // ignore storage errors
  }
  return 'light';
}

function readInitialPage(): AppPage {
  const hash = window.location.hash.replace('#', '');
  if (hash === 'corridors' || hash === 'history' || hash === 'about') {
    return hash;
  }
  return 'terminals';
}

function readGuestHistory(): SearchHistoryEntry[] {
  try {
    const raw = localStorage.getItem(GUEST_HISTORY_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SearchHistoryEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return [];
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [currentPage, setCurrentPage] = useState<AppPage>(readInitialPage);

  // Auth session state (token kept strictly in React memory, never localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // Terminal discovery & filtering state
  const [terminals, setTerminals] = useState<Terminal[]>(ADDIS_TERMINALS);
  const [totalTerminalCount, setTotalTerminalCount] = useState<number>(ADDIS_TERMINALS.length);
  const [loadingTerminals, setLoadingTerminals] = useState<boolean>(true);
  const [terminalsError, setTerminalsError] = useState<string | null>(null);
  const [reloadTick, setReloadTick] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [subcityFilter, setSubcityFilter] = useState('all');
  const [corridorFilter, setCorridorFilter] = useState('all');
  const [selectedTerminal, setSelectedTerminal] = useState<Terminal | null>(ADDIS_TERMINALS[0]);

  // Route & Map state
  const [origin, setOrigin] = useState<PlaceOrigin | null>(null);
  const [locating, setLocating] = useState(false);
  const [pickOriginMode, setPickOriginMode] = useState(false);
  const [route, setRoute] = useState<RouteResponse | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeRetryTick, setRouteRetryTick] = useState(0);

  // Search history state
  const [historyEntries, setHistoryEntries] = useState<SearchHistoryEntry[]>(readGuestHistory);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Apply Tailwind dark class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Sync URL hash navigation
  useEffect(() => {
    const onHashChange = () => {
      setCurrentPage(readInitialPage());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleNavigate = useCallback((page: AppPage) => {
    setCurrentPage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Load filtered terminals from backend API
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoadingTerminals(true);
      setTerminalsError(null);
      try {
        const res = await fetchTerminals({
          query: searchQuery,
          subcity: subcityFilter,
          corridor: corridorFilter,
        });
        if (!cancelled) {
          setTerminals(res.terminals);
          setTotalTerminalCount(res.totalCount);
          setSelectedTerminal((prev) => {
            if (prev && res.terminals.some((t) => t.id === prev.id)) return prev;
            return res.terminals[0] ?? null;
          });
        }
      } catch (err) {
        if (!cancelled) {
          setTerminalsError(
            err instanceof Error ? err.message : 'Unable to reach terminal directory API.'
          );
          setTerminals([]);
        }
      } finally {
        if (!cancelled) setLoadingTerminals(false);
      }
    }, 140);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, subcityFilter, corridorFilter, reloadTick]);

  // Load route whenever origin and selectedTerminal are both present
  useEffect(() => {
    if (!origin || !selectedTerminal) {
      setRoute(null);
      setRouteError(null);
      return;
    }

    let cancelled = false;
    const loadRoute = async () => {
      setRouteLoading(true);
      setRouteError(null);
      try {
        const data = await fetchRoute(
          { lat: origin.lat, lng: origin.lng },
          { lat: selectedTerminal.lat, lng: selectedTerminal.lng }
        );
        if (!cancelled) {
          setRoute(data);
        }
      } catch (err) {
        if (!cancelled) {
          setRoute(null);
          setRouteError(err instanceof Error ? err.message : 'Failed to calculate route.');
        }
      } finally {
        if (!cancelled) setRouteLoading(false);
      }
    };

    loadRoute();
    return () => {
      cancelled = true;
    };
  }, [origin?.lat, origin?.lng, selectedTerminal?.id, selectedTerminal?.lat, selectedTerminal?.lng, routeRetryTick]);

  // Sync history when auth state changes
  useEffect(() => {
    if (!authToken) {
      setHistoryEntries(readGuestHistory());
      setHistoryError(null);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const res = await fetchServerHistory(authToken);
        if (!cancelled) setHistoryEntries(res.items);
      } catch (err) {
        if (!cancelled) {
          setHistoryError(err instanceof Error ? err.message : 'Failed to load search history.');
        }
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const recordHistoryEntry = useCallback(
    async (entry: Omit<SearchHistoryEntry, 'id' | 'timestamp'>) => {
      if (authToken) {
        try {
          const res = await saveServerHistory(authToken, entry);
          setHistoryEntries(res.items);
        } catch {
          // Do not block navigation if history save fails
        }
        return;
      }

      const localEntry: SearchHistoryEntry = {
        ...entry,
        id: `local-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      setHistoryEntries((prev) => {
        const next = [localEntry, ...prev].slice(0, 30);
        try {
          localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
        return next;
      });
    },
    [authToken]
  );

  const handleCommitSearch = () => {
    recordHistoryEntry({
      query: searchQuery.trim(),
      subcityFilter,
      corridorFilter,
      resultCount: terminals.length,
      selectedTerminalId: selectedTerminal?.id,
      selectedTerminalName: selectedTerminal?.name,
    });
  };

  const handleSelectTerminal = (terminal: Terminal) => {
    setSelectedTerminal(terminal);
  };

  const handleUseCurrentLocation = useCallback(() => {
    if (!navigator.geolocation) {
      toast.error('Browser geolocation is not supported on this device.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        try {
          const place = await reverseGeocode(latitude, longitude);
          setOrigin(place);
          toast.success('Starting point updated from GPS.');
        } catch {
          setOrigin({
            id: `gps-${Date.now()}`,
            label: 'Current GPS Location',
            sublabel: `${latitude.toFixed(4)}, ${longitude.toFixed(4)}`,
            lat: latitude,
            lng: longitude,
          });
          toast.info('Using raw GPS coordinates (reverse lookup unavailable).');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        toast.error('Location access was denied or timed out. Pick a starting landmark or pin on the map.');
      },
      { timeout: 7000 }
    );
  }, []);

  const handleMapSelectOrigin = useCallback(async (lat: number, lng: number) => {
    setPickOriginMode(false);
    try {
      const place = await reverseGeocode(lat, lng);
      setOrigin(place);
      toast.success(`Start point set to ${place.label}`);
    } catch {
      setOrigin({
        id: `pin-${Date.now()}`,
        label: `Pinned (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        sublabel: 'Selected map location',
        lat,
        lng,
      });
      toast.info('Pinned coordinates set as starting point.');
    }
  }, []);

  const handleLogin = async (email: string, password: string) => {
    const res = await loginAccount(email, password);
    setAuthToken(res.token);
    setUser(res.user);
    toast.success(`Signed in as ${res.user.name}.`);
  };

  const handleRegister = async (name: string, email: string, password: string) => {
    const res = await registerAccount(name, email, password);
    setAuthToken(res.token);
    setUser(res.user);
    toast.success(`Account created for ${res.user.name}.`);
  };

  const handleLogout = async () => {
    if (authToken) {
      await logoutAccount(authToken);
    }
    setAuthToken(null);
    setUser(null);
    toast.info('Signed out.');
  };

  const handleDeleteHistory = async (id: string) => {
    if (authToken) {
      try {
        const res = await deleteServerHistoryItem(authToken, id);
        setHistoryEntries(res.items);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not delete history entry.');
      }
      return;
    }

    setHistoryEntries((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try {
        localStorage.setItem(GUEST_HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  const handleClearHistory = async () => {
    if (authToken) {
      try {
        const res = await clearServerHistory(authToken);
        setHistoryEntries(res.items);
        toast.success('Search history cleared.');
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Could not clear history.');
      }
      return;
    }

    setHistoryEntries([]);
    try {
      localStorage.removeItem(GUEST_HISTORY_KEY);
    } catch {
      // ignore storage errors
    }
    toast.success('Search history cleared.');
  };

  const handleRunHistoryEntry = (entry: SearchHistoryEntry) => {
    setSearchQuery(entry.query);
    setSubcityFilter(entry.subcityFilter);
    setCorridorFilter(entry.corridorFilter);
    if (entry.selectedTerminalId) {
      const target = ADDIS_TERMINALS.find((t) => t.id === entry.selectedTerminalId);
      if (target) setSelectedTerminal(target);
    }
    handleNavigate('terminals');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSubcityFilter('all');
    setCorridorFilter('all');
  };

  const handleInspectFromCorridors = (terminal: Terminal) => {
    setSearchQuery('');
    setSubcityFilter('all');
    setCorridorFilter('all');
    setSelectedTerminal(terminal);
    handleNavigate('terminals');
  };

  const handleFilterCorridorFromCorridors = (corridor: CorridorDirection) => {
    setSearchQuery('');
    setSubcityFilter('all');
    setCorridorFilter(corridor);
    handleNavigate('terminals');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Toaster position="top-right" theme={theme} richColors />

      <Navbar
        currentPage={currentPage}
        onNavigate={handleNavigate}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <main className="flex-1">
        {currentPage === 'terminals' && (
          <TerminalDiscoveryPage
            terminals={terminals}
            totalTerminalCount={totalTerminalCount}
            loadingTerminals={loadingTerminals}
            terminalsError={terminalsError}
            onRetryTerminals={() => setReloadTick((n) => n + 1)}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            subcityFilter={subcityFilter}
            onSubcityFilterChange={setSubcityFilter}
            corridorFilter={corridorFilter}
            onCorridorFilterChange={setCorridorFilter}
            onCommitSearch={handleCommitSearch}
            onResetFilters={handleResetFilters}
            selectedTerminal={selectedTerminal}
            onSelectTerminal={handleSelectTerminal}
            allTerminalsForLookup={ADDIS_TERMINALS}
            origin={origin}
            onChangeOrigin={setOrigin}
            onUseCurrentLocation={handleUseCurrentLocation}
            locating={locating}
            pickOriginMode={pickOriginMode}
            onTogglePickOriginMode={() => setPickOriginMode((prev) => !prev)}
            onMapSelectOrigin={handleMapSelectOrigin}
            route={route}
            routeLoading={routeLoading}
            routeError={routeError}
            onRetryRoute={() => setRouteRetryTick((n) => n + 1)}
            theme={theme}
            onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          />
        )}

        {currentPage === 'corridors' && (
          <CorridorsPage
            terminals={ADDIS_TERMINALS}
            onInspectTerminal={handleInspectFromCorridors}
            onFilterCorridor={handleFilterCorridorFromCorridors}
          />
        )}

        {currentPage === 'history' && (
          <SearchHistoryPage
            entries={historyEntries}
            loading={historyLoading}
            error={historyError}
            user={user}
            onRunEntry={handleRunHistoryEntry}
            onDeleteEntry={handleDeleteHistory}
            onClearAll={handleClearHistory}
            onGoToTerminals={() => handleNavigate('terminals')}
          />
        )}

        {currentPage === 'about' && (
          <AboutPage onGoToTerminals={() => handleNavigate('terminals')} />
        )}
      </main>

      <Footer
        onNavigate={handleNavigate}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        onLogin={handleLogin}
        onRegister={handleRegister}
        onLogout={handleLogout}
      />
    </div>
  );
}
