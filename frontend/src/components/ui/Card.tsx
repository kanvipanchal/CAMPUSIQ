import React from 'react';
import type { ReactNode } from 'react';
import { cn } from '../../utils';

interface CardProps {
  children?: ReactNode;
  className?: string;
  hover?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

export const Card = ({
  children,
  className,
  hover = false,
  padding = 'md',
}: CardProps) => {
  const paddings = {
    none: '',
    sm: 'p-4',
    md: 'p-6',
    lg: 'p-8',
  };

  return (
    <div
      className={cn(
        'bg-white rounded-xl border border-slate-200 shadow-sm',
        paddings[padding],
        hover && 'transition-all duration-200 hover:shadow-lg hover:-translate-y-1',
        className
      )}
    >
      {children}
    </div>
  );
};

export const CardHeader = ({
  children,
  className,
  action,
}: {
  children?: ReactNode;
  className?: string;
  action?: ReactNode;
}) => (
  <div className={cn('flex items-center justify-between mb-4', className)}>
    {children && <div>{children}</div>}
    {action && <div>{action}</div>}
  </div>
);

export const CardTitle = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => (
  <h3 className={cn('text-lg font-semibold text-slate-900', className)}>{children}</h3>
);

export const CardDescription = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => (
  <p className={cn('text-sm text-slate-500 mt-1', className)}>{children}</p>
);

export const CardContent = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => <div className={cn('', className)}>{children}</div>;

export const CardFooter = ({
  children,
  className,
}: {
  children?: ReactNode;
  className?: string;
}) => (
  <div className={cn('mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-2', className)}>
    {children}
  </div>
);