import React, { useState, useEffect } from 'react';
import { Menu, Plus, Sun, Moon, Cloud, HardDrive } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useHabits } from '../../context/HabitContext';
import { formatFriendlyDate, getTodayString } from '../../utils/dateUtils';

interface HeaderProps {
  onToggleSidebar: () => void;
  onOpenAddHabit: () => void;
  isSidebarCollapsed?: boolean;
}

export const Header: React.FC<HeaderProps> = ({ 
  onToggleSidebar, 
  onOpenAddHabit,
  isSidebarCollapsed = false
}) => {
  const { user, isFirebaseMode } = useAuth();
  const { todayStr } = useHabits();
  const [isDark, setIsDark] = useState<boolean>(() => {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  });

  const friendlyToday = formatFriendlyDate(todayStr || getTodayString());

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const toggleTheme = () => {
    const nextTheme = isDark ? 'light' : 'dark';
    setIsDark(!isDark);
    document.documentElement.setAttribute('data-theme', nextTheme);
    localStorage.setItem('habitflow_theme', nextTheme);
    window.dispatchEvent(new CustomEvent('habitflow-theme-change', { detail: nextTheme }));
  };

  useEffect(() => {
    const syncTheme = () => {
      const savedTheme = localStorage.getItem('habitflow_theme');
      if (savedTheme === 'dark') {
        document.documentElement.setAttribute('data-theme', 'dark');
        setIsDark(true);
      } else if (savedTheme === 'system') {
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
        setIsDark(prefersDark);
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
        setIsDark(false);
      }
    };
    syncTheme();
    window.addEventListener('habitflow-theme-change', syncTheme);
    return () => window.removeEventListener('habitflow-theme-change', syncTheme);
  }, []);

  return (
    <header className="app-header">
      <div className="header-left">
        <button 
          type="button"
          onClick={onToggleSidebar}
          className="header-hamburger-btn"
          title={isSidebarCollapsed ? 'Expand navigation' : 'Toggle navigation'}
          aria-label="Toggle navigation menu"
        >
          <Menu size={22} />
        </button>
        <div className="header-title-group">
          <h1>
            {getGreeting()}, {user?.displayName?.split(' ')[0] || 'Friend'}
          </h1>
          <p className="header-subtitle">{friendlyToday}</p>
        </div>
      </div>

      <div className="header-right">
        {/* Sync Mode Badge */}
        <span
          className={`badge ${isFirebaseMode ? 'badge-emerald' : 'badge-neutral'}`}
          title={isFirebaseMode ? 'Syncing to Firebase Cloud' : 'Running in Local Storage Mode'}
        >
          {isFirebaseMode ? <Cloud size={13} /> : <HardDrive size={13} />}
          <span className="hide-on-mobile">{isFirebaseMode ? 'Cloud Synced' : 'Local Mode'}</span>
        </span>

        {/* Theme Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          className="icon-btn"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle Color Theme"
        >
          {isDark ? <Sun size={16} color="var(--accent-amber)" /> : <Moon size={16} />}
        </button>

        {/* Quick Add Habit Button */}
        <button
          type="button"
          onClick={onOpenAddHabit}
          className="btn btn-primary"
        >
          <Plus size={16} strokeWidth={2.25} />
          <span>New Habit</span>
        </button>
      </div>
    </header>
  );
};
