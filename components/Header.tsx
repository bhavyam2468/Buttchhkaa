import React from 'react';
import { APP_TITLE } from '../constants';
import { SunIcon, MoonIcon } from './Icons';

interface HeaderProps {
  isDarkMode: boolean;
  setIsDarkMode: (isDark: boolean) => void;
}

export const Header: React.FC<HeaderProps> = ({ isDarkMode, setIsDarkMode }) => {
  return (
    <header className="flex-shrink-0 py-6 sm:py-8 flex items-center justify-between border-b border-gray-200 dark:border-zinc-700">
      <h1 className="text-2xl font-bold text-gray-900 dark:text-zinc-100 tracking-tight">{APP_TITLE}</h1>
      <button
        onClick={() => setIsDarkMode(!isDarkMode)}
        className="p-2 rounded-full text-zinc-500 dark:text-zinc-400 hover:bg-gray-200 dark:hover:bg-zinc-800 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-100 dark:focus:ring-offset-zinc-900 focus:ring-zinc-500 transition-colors duration-300"
        aria-label="Toggle dark mode"
      >
        {isDarkMode ? <SunIcon /> : <MoonIcon />}
      </button>
    </header>
  );
};