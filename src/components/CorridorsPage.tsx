import React from 'react';
import { ArrowRight, MapPin } from 'lucide-react';
import { CORRIDOR_OPTIONS } from '../data/terminals';
import type { CorridorDirection, Terminal } from '../types/terminal';

interface CorridorsPageProps {
  terminals: Terminal[];
  onInspectTerminal: (terminal: Terminal) => void;
  onFilterCorridor: (corridor: CorridorDirection) => void;
}

const CORRIDOR_SUMMARY: Record<CorridorDirection, string> = {
  Central: 'Inner-city civic squares and cross-town interchange hubs in Kirkos and Lideta.',
  East: 'Bole and Yeka transit nodes extending toward Bole Airport, Megenagna, CMC, and Ayat.',
  North: 'Arada and Gullele hubs linking Piassa, university campuses, and the Entoto ridge.',
  South: 'Kirkos, Nifas Silk-Lafto, and Akaki Kality gateways toward Gotera, Jemo, and Kality.',
  West: 'Addis Ketema and Kolfe Keranio hubs connecting Mercato, Sarbet, and Tor Hailoch.',
};

export const CorridorsPage: React.FC<CorridorsPageProps> = ({
  terminals,
  onInspectTerminal,
  onFilterCorridor,
}) => {
  return (
    <section className="py-10 sm:py-14 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            Geographic Organization
          </p>
          <h1
            className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance"
            style={{ fontSize: 'clamp(1.85rem, 3vw, 2.5rem)' }}
          >
            Addis Ababa Corridors &amp; Hub Index
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
            Browse verified transit nodes grouped by geographic corridor. Click any hub to center it on the map and calculate a route from your starting location.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {CORRIDOR_OPTIONS.map((corridor, idx) => {
            const hubs = terminals.filter((t) => t.corridor === corridor);
            return (
              <article
                key={corridor}
                className={`bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 flex flex-col justify-between gap-5 ${
                  idx === 0 ? 'md:col-span-2' : ''
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                  <div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                      0{idx + 1}. {corridor} Corridor ·{' '}
                      <span className="font-mono tabular-nums">{hubs.length} hubs</span>
                    </div>
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-1">
                      {corridor} Addis Ababa
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                      {CORRIDOR_SUMMARY[corridor]}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onFilterCorridor(corridor)}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-200 hover:border-slate-900 dark:hover:border-amber-500 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 self-start cursor-pointer transition-colors"
                  >
                    Filter in Directory
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {hubs.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    No hubs documented in this corridor yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {hubs.map((hub) => (
                      <div
                        key={hub.id}
                        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white">
                            {hub.name}
                            {hub.amharicName ? ` · ${hub.amharicName}` : ''}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {hub.subcity} Subcity · {hub.locality}
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <span className="font-mono tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {hub.lat.toFixed(4)}, {hub.lng.toFixed(4)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onInspectTerminal(hub)}
                            className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-900 dark:hover:bg-amber-500 text-slate-900 dark:text-slate-100 hover:text-white dark:hover:text-slate-950 text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
                          >
                            <MapPin className="w-3 h-3" />
                            Open on Map
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};
