import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { AppPage } from './Navbar';

interface FooterProps {
  onNavigate: (page: AppPage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, theme, onToggleTheme }) => {
  const handleLink = (e: React.MouseEvent, page: AppPage) => {
    e.preventDefault();
    onNavigate(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-300 border-t border-slate-800">
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
        <div>
          <div className="font-display text-xl font-extrabold tracking-tight text-white">
            Taxi<span className="text-amber-500">Tera</span>
          </div>
          <p className="text-xs text-slate-400 mt-1.5 max-w-sm">
            Addis Ababa taxi terminal discovery and route navigation. Coordinates sourced from OpenStreetMap Nominatim.
          </p>
        </div>

        <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-6 text-sm text-slate-300">
          <a
            href="#terminals"
            onClick={(e) => handleLink(e, 'terminals')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Terminals
          </a>
          <a
            href="#corridors"
            onClick={(e) => handleLink(e, 'corridors')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            Corridors
          </a>
          <a
            href="#history"
            onClick={(e) => handleLink(e, 'history')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            History
          </a>
          <a
            href="#about"
            onClick={(e) => handleLink(e, 'about')}
            className="hover:text-white transition-colors whitespace-nowrap"
          >
            About &amp; Credits
          </a>
        </nav>

        <button
          type="button"
          onClick={onToggleTheme}
          className="px-3.5 py-2 rounded-lg border border-slate-800 bg-slate-900 hover:bg-slate-800 text-xs font-medium text-slate-200 inline-flex items-center gap-2 whitespace-nowrap cursor-pointer transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-slate-300" />}
          {theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        </button>
      </div>
    </footer>
  );
};
