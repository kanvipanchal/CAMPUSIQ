import React from 'react';
import { useLocation, NavLink } from 'react-router-dom';
import { cn } from '../../utils';
import { Bell, Search, User, LogOut, Menu, Sun, Moon, ChevronDown } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface TopNavProps {
  onMenuClick: () => void;
}

export const TopNav = ({ onMenuClick }: TopNavProps) => {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const [isProfileOpen, setIsProfileOpen] = React.useState(false);
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  React.useEffect(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme === 'dark' || (!savedTheme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
      setIsDarkMode(true);
      document.documentElement.classList.add('dark');
    }
  }, []);

  const toggleDarkMode = () => {
    const newDarkMode = !isDarkMode;
    setIsDarkMode(newDarkMode);
    localStorage.setItem('theme', newDarkMode ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', newDarkMode);
  };

  const getCurrentPageTitle = () => {
    const path = location.pathname;
    if (path.includes('/admin/')) {
      const segments = path.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const page = segments[1].replace(/-/g, ' ');
        return page.charAt(0).toUpperCase() + page.slice(1);
      }
      return 'Dashboard';
    }
    if (path.includes('/faculty/')) {
      const segments = path.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const page = segments[1].replace(/-/g, ' ');
        return page.charAt(0).toUpperCase() + page.slice(1);
      }
      return 'Dashboard';
    }
    if (path.includes('/student/')) {
      const segments = path.split('/').filter(Boolean);
      if (segments.length >= 2) {
        const page = segments[1].replace(/-/g, ' ');
        return page.charAt(0).toUpperCase() + page.slice(1);
      }
      return 'Dashboard';
    }
    return 'CampusIQ';
  };

  if (!user) return null;

  const roleColors = {
    ADMIN: 'bg-purple-100 text-purple-700',
    FACULTY: 'bg-blue-100 text-blue-700',
    STUDENT: 'bg-green-100 text-green-700',
  };

  const roleIcons = {
    ADMIN: <User className="w-4 h-4" />,
    FACULTY: <User className="w-4 h-4" />,
    STUDENT: <User className="w-4 h-4" />,
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200 lg:ml-64">
      <div className="flex items-center justify-between h-16 px-4 sm:px-6">
        {/* Left side */}
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label="Open menu"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="hidden sm:block">
            <h1 className="text-lg font-semibold text-slate-900">{getCurrentPageTitle()}</h1>
            <p className="text-xs text-slate-500 capitalize">{role?.toLowerCase()} panel</p>
          </div>
        </div>

        {/* Center - Search */}
        <div className="hidden md:block w-72 md:w-96">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition-colors"
              aria-label="Search"
            />
          </div>
        </div>

        {/* Right side */}
        <div className="flex items-center gap-2">
          {/* Theme toggle */}
          <button
            onClick={toggleDarkMode}
            className="p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            aria-label={isDarkMode ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          {/* Notifications */}
          <button className="relative p-2 text-slate-500 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors" aria-label="Notifications">
            <Bell className="w-5 h-5" />
            <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />
          </button>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setIsProfileOpen(!isProfileOpen)}
              className="flex items-center gap-2 p-1.5 pr-3 hover:bg-slate-100 rounded-lg transition-colors"
              aria-expanded={isProfileOpen}
              aria-haspopup="true"
            >
              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600">
                {roleIcons[role || 'STUDENT']}
              </div>
              <div className="hidden md:block text-left">
                <p className="text-sm font-medium text-slate-900 truncate max-w-[150px]">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-slate-500 capitalize">{role?.toLowerCase()}</p>
              </div>
              <ChevronDown className="w-4 h-4 text-slate-500" />
            </button>

            {isProfileOpen && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setIsProfileOpen(false)} />
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-slate-200 py-1 z-50 animate-fadeIn">
                  <div className="px-4 py-3 border-b border-slate-100">
                    <p className="text-sm font-medium text-slate-900">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-slate-500">{user.email}</p>
                  </div>
                  <NavLink
                    to={role === 'ADMIN' ? '/admin/dashboard' : role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'}
                    className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <User className="w-4 h-4" />
                    Profile
                  </NavLink>
                  <NavLink
                    to="/settings"
                    className="flex items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => setIsProfileOpen(false)}
                  >
                    <Sun className="w-4 h-4" />
                    Settings
                  </NavLink>
                  <hr className="my-1 border-slate-100" />
                  <button
                    onClick={logout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="w-4 h-4" />
                    Logout
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};