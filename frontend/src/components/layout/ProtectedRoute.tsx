import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Spinner } from '../ui/Spinner';

interface ProtectedRouteProps {
  allowedRoles: ('ADMIN' | 'FACULTY' | 'STUDENT')[];
  children: React.ReactNode;
  fallbackPath?: string;
}

export const ProtectedRoute = ({ allowedRoles, children, fallbackPath = '/login' }: ProtectedRouteProps) => {
  const { role, isLoading, isAuthenticated } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to={fallbackPath} state={{ from: location }} replace />;
  }

  if (role && !allowedRoles.includes(role)) {
    // Redirect to appropriate dashboard based on role
    const dashboardPaths = {
      ADMIN: '/admin/dashboard',
      FACULTY: '/faculty/dashboard',
      STUDENT: '/student/dashboard',
    };
    return <Navigate to={dashboardPaths[role]} replace />;
  }

  return <>{children}</>;
};

export const AdminRoute = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute allowedRoles={['ADMIN']}>{children}</ProtectedRoute>
);

export const FacultyRoute = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute allowedRoles={['FACULTY']}>{children}</ProtectedRoute>
);

export const StudentRoute = ({ children }: { children: React.ReactNode }) => (
  <ProtectedRoute allowedRoles={['STUDENT']}>{children}</ProtectedRoute>
);

export const GuestRoute = ({ children }: { children: React.ReactNode }) => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};