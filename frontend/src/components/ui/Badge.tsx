import React from 'react';
import { cn } from '../../utils';

interface BadgeProps {
  children: React.ReactNode;
  variant?: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'default' | 'secondary' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  dot?: boolean;
}

export const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  className,
  dot = false,
}: BadgeProps) => {
  const variants = {
    primary: 'bg-primary-100 text-primary-800',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    danger: 'bg-red-100 text-red-800',
    info: 'bg-cyan-100 text-cyan-800',
    default: 'bg-slate-100 text-slate-800',
    secondary: 'bg-sky-100 text-sky-800',
    outline: 'border border-slate-300 text-slate-700 bg-transparent',
  };

  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1 text-sm',
  };

  const dotColors = {
    primary: 'bg-primary-500',
    success: 'bg-green-500',
    warning: 'bg-yellow-500',
    danger: 'bg-red-500',
    info: 'bg-cyan-500',
    default: 'bg-slate-500',
    secondary: 'bg-sky-500',
    outline: 'bg-transparent',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 font-medium rounded-full',
        variants[variant],
        sizes[size],
        className
      )}
    >
      {dot && <span className={cn('w-1.5 h-1.5 rounded-full', dotColors[variant])} />}
      {children}
    </span>
  );
};

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md' | 'lg';
  showDot?: boolean;
}

export const StatusBadge = ({ status, size = 'md', showDot = true }: StatusBadgeProps) => {
  const statusConfig: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
    PRESENT: { label: 'Present', variant: 'success' },
    ABSENT: { label: 'Absent', variant: 'danger' },
    LATE: { label: 'Late', variant: 'warning' },
    EXCUSED: { label: 'Excused', variant: 'info' },
    PUBLISHED: { label: 'Published', variant: 'success' },
    DRAFT: { label: 'Draft', variant: 'default' },
    ACTIVE: { label: 'Active', variant: 'success' },
    INACTIVE: { label: 'Inactive', variant: 'default' },
    PENDING: { label: 'Pending', variant: 'warning' },
    APPROVED: { label: 'Approved', variant: 'success' },
    REJECTED: { label: 'Rejected', variant: 'danger' },
  };

  const config = statusConfig[status] || { label: status, variant: 'default' };

  return <Badge variant={config.variant} size={size} dot={showDot}>{config.label}</Badge>;
};