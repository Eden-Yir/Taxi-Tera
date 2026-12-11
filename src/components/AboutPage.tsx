import React from 'react';

interface AboutPageProps {
  onGoToTerminals: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onGoToTerminals }) => {
  return (
    <section className="py-10 sm:py-14 bg-slate-50 dark:bg-slate-950 transition-colors">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-10">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-amber-700 dark:text-amber-400">
            About TaxiTera &amp; Credits
          </p>
          <h1
            className="font-display font-bold tracking-tight text-slate-900 dark:text-white text-balance"
            style={{ fontSize: 'clamp(1.9rem, 3.2vw, 2.6rem)' }}
          >
            Making Addis Ababa taxi terminal discovery clear and verifiable.
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            In Addis Ababa, shared minibuses and taxis organize around neighborhood hubs known locally as <em>Tera</em>. TaxiTera helps commuters, students, and visitors locate major transit hubs across the city, inspect geographic coordinates on an interactive map, and check road routes from their starting point.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              01. Data Accuracy &amp; Verification Policy
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Every terminal latitude, longitude, and subcity/locality reference in TaxiTera was verified against OpenStreetMap Nominatim. Where street-level stall layouts, official operating hours, or regulated ETB fares cannot be verified without on-site field work, the interface explicitly flags them as pending verification rather than inventing estimates.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Driving routes are queried live from OSRM (or OpenRouteService when configured). If external routing is unreachable, the app switches transparently to straight-line reference distance and warns that it is not a verified driving route.
            </p>
          </article>

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              02. Technologies Actually Used
            </h2>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Frontend:</span> React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, Sonner notifications.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Mapping &amp; Routing:</span> Leaflet, OpenStreetMap Nominatim geocoding, CARTO Voyager &amp; Dark Matter basemaps, OSRM driving directions.
              </li>
              <li>
                <span className="font-semibold text-slate-900 dark:text-white">Backend API:</span> Node.js &amp; Express server handling terminal queries, geocoding/routing proxies, scrypt password hashing, HMAC-SHA256 Bearer sessions, and runtime search history.
              </li>
            </ul>
          </article>

          <article className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 md:col-span-2">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              03. Project Contribution &amp; Current Scope
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              My contribution centers on designing and engineering TaxiTera as an Addis Ababa commuter utility: normalizing bilingual/alias search matching (handling variations like <em>6 Kilo</em>, <em>Sidist Kilo</em>, <em>Merkato</em>, and <em>Piassa</em>), building the separated API service layer, implementing accessible light and dark themes, interactive map selection, and honest verification states.
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Current limitation: user registration, login sessions, and server-side search history currently persist in server memory for runtime demonstration. Connecting a persistent database (such as PostgreSQL or MongoDB) and conducting on-ground terminal bay surveys are the next milestones for production rollout.
            </p>

            <div className="pt-2">
              <button
                type="button"
                onClick={onGoToTerminals}
                className="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-amber-500 text-white dark:text-slate-950 text-xs font-semibold hover:bg-slate-800 dark:hover:bg-amber-400 transition-colors cursor-pointer"
              >
                Open Terminal Directory
              </button>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
};
