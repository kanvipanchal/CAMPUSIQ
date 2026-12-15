import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { cn } from '../../utils';
import {
  LayoutDashboard,
  Users,
  UserPlus,
  GraduationCap,
  BookOpen,
  ClipboardList,
  FileText,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  ChevronRight,
  User,
  Shield,
  Award,
  Calendar,
  CheckSquare,
  TrendingUp,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
  roles: ('ADMIN' | 'FACULTY' | 'STUDENT')[];
  children?: NavItem[];
}

const adminNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/admin/dashboard',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Register Student',
    path: '/admin/register-student',
    icon: <UserPlus className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Register Faculty',
    path: '/admin/register-faculty',
    icon: <UserPlus className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Manage Students',
    path: '/admin/manage-students',
    icon: <Users className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Manage Faculty',
    path: '/admin/manage-faculty',
    icon: <Users className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Departments & Courses',
    path: '/admin/departments-courses',
    icon: <BookOpen className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Assign Faculty',
    path: '/admin/assign-faculty',
    icon: <GraduationCap className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Manage Marks',
    path: '/admin/manage-marks',
    icon: <ClipboardList className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Attendance Reports',
    path: '/admin/attendance-reports',
    icon: <Calendar className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
  {
    label: 'Marks Reports',
    path: '/admin/marks-reports',
    icon: <BarChart3 className="w-5 h-5" />,
    roles: ['ADMIN'],
  },
];

const facultyNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/faculty/dashboard',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'My Classes',
    path: '/faculty/my-classes',
    icon: <GraduationCap className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'My Subjects',
    path: '/faculty/my-subjects',
    icon: <BookOpen className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'Student List',
    path: '/faculty/student-list',
    icon: <Users className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'Mark Attendance',
    path: '/faculty/mark-attendance',
    icon: <CheckSquare className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'Attendance History',
    path: '/faculty/attendance-history',
    icon: <Calendar className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'Enter Marks',
    path: '/faculty/enter-marks',
    icon: <ClipboardList className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
  {
    label: 'Marks History',
    path: '/faculty/marks-history',
    icon: <FileText className="w-5 h-5" />,
    roles: ['FACULTY'],
  },
];

const studentNavItems: NavItem[] = [
  {
    label: 'Dashboard',
    path: '/student/dashboard',
    icon: <LayoutDashboard className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'My Profile',
    path: '/student/profile',
    icon: <User className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'My Class & Subjects',
    path: '/student/class-subjects',
    icon: <GraduationCap className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'My Faculty',
    path: '/student/faculty',
    icon: <Users className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Attendance',
    path: '/student/attendance',
    icon: <Calendar className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'My Marks',
    path: '/student/marks',
    icon: <Award className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Academic Assistant',
    path: '/student/academic-assistant',
    icon: <Sparkles className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
  {
    label: 'Academic History',
    path: '/student/academic-history',
    icon: <TrendingUp className="w-5 h-5" />,
    roles: ['STUDENT'],
  },
];

export const Sidebar = () => {
  const { role, logout } = useAuth();
  const location = useLocation();
  const [isMobileOpen, setIsMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);

  const getNavItems = () => {
    switch (role) {
      case 'ADMIN':
        return adminNavItems;
      case 'FACULTY':
        return facultyNavItems;
      case 'STUDENT':
        return studentNavItems;
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  const roleLabels = {
    ADMIN: 'Administrator',
    FACULTY: 'Faculty',
    STUDENT: 'Student',
  };

  const roleIcons = {
    ADMIN: <Shield className="w-5 h-5" />,
    FACULTY: <GraduationCap className="w-5 h-5" />,
    STUDENT: <Award className="w-5 h-5" />,
  };

  if (!role) return null;

  return (
    <>
      {/* Mobile overlay */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setIsMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-200 transition-all duration-300 ease-in-out flex flex-col',
          'w-64',
          !collapsed && 'lg:w-64',
          collapsed && 'lg:w-20',
          isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0',
        )}
        aria-label="Main navigation"
      >
        {/* Logo */}
        <div className={cn('flex items-center justify-between h-16 px-4 border-b border-slate-200', collapsed && 'justify-center')}>
          <NavLink to={role === 'ADMIN' ? '/admin/dashboard' : role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard'} className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-white" />
            </div>
            {!collapsed && (
              <span className="font-bold text-lg text-slate-900">CampusIQ</span>
            )}
          </NavLink>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className={cn('p-1.5 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors', collapsed && 'lg:hidden')}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronRight className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" role="navigation" aria-label="Main menu">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                  'group',
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  collapsed && 'justify-center px-2'
                )
              }
              title={collapsed ? item.label : undefined}
            >
              <span className={cn('flex-shrink-0 w-5 h-5', collapsed && 'mx-auto')}>{item.icon}</span>
              {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
            </NavLink>
          ))}
        </nav>

        {/* User section */}
        <div className={cn('p-4 border-t border-slate-200', collapsed && 'items-center')}>
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 flex-shrink-0">
              {roleIcons[role]}
            </div>
            {!collapsed && (
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">{roleLabels[role]}</p>
                <p className="text-xs text-slate-500 truncate">Panel</p>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              onClick={logout}
              className="mt-3 w-full flex items-center gap-3 px-3 py-2 text-sm font-medium text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            >
              <LogOut className="w-5 h-5" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
};