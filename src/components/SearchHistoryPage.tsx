import React from 'react';
import { Clock, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { AuthUser, SearchHistoryEntry } from '../types/terminal';

interface SearchHistoryPageProps {
  entries: SearchHistoryEntry[];
  loading: boolean;
  error: string | null;
  user: AuthUser | null;
  onRunEntry: (entry: SearchHistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onGoToTerminals: () => void;
}

export const SearchHistoryPage: React.FC<SearchHistoryPageProps> = ({
  entries,
  loading,
  error,
  user,
  onRunEntry,
  onDeleteEntry,
  onClearAll,
  onGoToTerminals,
}) => {
  return (
    <section className="py-10 sm:py-14 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-amber-700 dark:text-amber-400 mb-1.5">
              Recent Activity
            </p>
            <h1
              className="font-display font-bold tracking-tight text-slate-900 dark:text-white"
              style={{ fontSize: 'clamp(1.85rem, 3vw, 2.4rem)' }}
            >
              Search History
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              {user
                ? `Synced to your current session account (${user.email}).`
                : 'Stored locally in this browser. Sign in to sync within an active server session.'}
            </p>
          </div>

          {entries.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All History
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-xs text-rose-700 dark:text-rose-300"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3" aria-busy="true">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-16 rounded-xl bg-slate-200/70 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center space-y-3">
            <Clock className="w-8 h-8 text-slate-400 mx-auto" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              No searches recorded yet
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Search for Addis Ababa terminals, filter by subcity or corridor, or select a hub on the map to build your quick-access history.
            </p>
            <button
              type="button"
              onClick={onGoToTerminals}
              className="mt-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
              Explore Terminals
            </button>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
            {entries.map((entry) => {
              const formattedDate = new Date(entry.timestamp).toLocaleString('en-US', {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });
              return (
                <div
                  key={entry.id}
                  className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {entry.query ? `"${entry.query}"` : entry.selectedTerminalName ?? 'Filtered browse'}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span>Subcity: {entry.subcityFilter}</span>
                      <span aria-hidden="true">·</span>
                      <span>Corridor: {entry.corridorFilter}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{entry.resultCount} matches</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{formattedDate}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRunEntry(entry)}
                      className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-amber-400 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Re-run Search
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      aria-label="Delete history entry"
                      className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-300 dark:hover:border-rose-800 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
