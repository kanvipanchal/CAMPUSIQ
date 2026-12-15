import React from 'react';
import type { ReactNode } from 'react';
import { cn } from '../../utils';

interface Column<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => ReactNode;
  className?: string;
  headerClassName?: string;
  width?: string;
}

interface TableBaseProps {
  isLoading?: boolean;
  emptyMessage?: string;
  emptyIcon?: ReactNode;
  striped?: boolean;
  hoverable?: boolean;
  className?: string;
}

type TableProps<T> = TableBaseProps & (
  | {
      columns: Column<T>[];
      data: T[];
      keyExtractor: (row: T) => string;
      onRowClick?: (row: T) => void;
      children?: never;
      pagination?: {
        currentPage: number;
        totalPages: number;
        onPageChange: (page: number) => void;
        pageSize?: number;
        totalItems?: number;
      };
      sortConfig?: { key: string; direction: 'asc' | 'desc' };
      onSort?: (key: string) => void;
    }
  | {
      children: ReactNode;
      columns?: never;
      data?: never;
      keyExtractor?: never;
      onRowClick?: never;
      pagination?: never;
      sortConfig?: never;
      onSort?: never;
    }
);

export const TableHeader = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <thead className={cn('bg-slate-50 border-b border-slate-200', className)}>{children}</thead>
);

export const TableBody = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <tbody className={cn('divide-y divide-slate-200', className)}>{children}</tbody>
);

export const TableRow = ({ children, className, onClick, hover = false }: { children: React.ReactNode; className?: string; onClick?: () => void; hover?: boolean }) => (
  <tr className={cn('transition-colors duration-150', hover && 'hover:bg-slate-50', onClick && 'cursor-pointer hover:bg-slate-50', className)} onClick={onClick}>{children}</tr>
);

export const TableHead = ({ children, className, onClick, width }: { children: React.ReactNode; className?: string; onClick?: () => void; width?: string }) => (
  <th scope="col" className={cn('px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider', className)} style={{ width }} onClick={onClick}>
    {children}
  </th>
);

export const TableCell = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <td className={cn('px-4 py-3 text-sm text-slate-700', className)}>{children}</td>
);

export const TableFooter = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn('bg-slate-50 border-t border-slate-200', className)}>{children}</div>
);

export function Table<T>(props: TableProps<T>) {
  if (props.data === undefined) {
    return (
      <div className={cn('overflow-x-auto rounded-lg border border-slate-200 bg-white', props.className)}>
        <table className="w-full" role="table">{props.children}</table>
      </div>
    );
  }

  const {
    columns,
    data,
    keyExtractor,
    isLoading = false,
    emptyMessage = 'No data available',
    emptyIcon,
    onRowClick,
    striped = true,
    hoverable = true,
    className,
    pagination,
    sortConfig,
    onSort,
  } = props;

  const handleSort = (key: string) => {
    if (onSort) {
      onSort(key);
    }
  };

  const SortIcon = ({ colKey }: { colKey: string }) => {
    if (sortConfig?.key !== colKey) {
      return (
        <svg className="w-4 h-4 text-slate-400 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return (
      <svg className="w-4 h-4 text-primary-500 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={sortConfig.direction === 'asc' ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} />
      </svg>
    );
  };

  if (isLoading) {
    return (
      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  className={cn(
                    'px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider',
                    column.headerClassName
                  )}
                  style={{ width: column.width }}
                >
                  {column.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {[...Array(5)].map((_, i) => (
              <tr key={i}>
                {columns.map((column) => (
                  <td key={column.key} className={cn('px-4 py-3', column.className)}>
                    <div className="h-4 bg-slate-200 animate-pulse rounded w-3/4" />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-white p-12 text-center">
        {emptyIcon || (
          <svg className="mx-auto h-12 w-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        )}
        <p className="mt-4 text-slate-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('overflow-x-auto rounded-lg border border-slate-200 bg-white', className)}>
      <table className="w-full" role="table">
        <thead className="bg-slate-50 border-b border-slate-200">
          <tr>
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className={cn(
                  'px-4 py-3 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider',
                  column.headerClassName,
                  onSort && column.render && 'cursor-pointer select-none hover:bg-slate-100'
                )}
                style={{ width: column.width }}
                onClick={() => column.render && handleSort(column.key)}
              >
                <div className="flex items-center gap-1">
                  {column.header}
                  {onSort && column.render && <SortIcon colKey={column.key} />}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">
          {data.map((row, rowIndex) => (
            <tr
              key={keyExtractor(row)}
              className={cn(
                'transition-colors duration-150',
                striped && rowIndex % 2 === 1 && 'bg-slate-50',
                hoverable && 'hover:bg-slate-50',
                onRowClick && 'cursor-pointer'
              )}
              onClick={() => onRowClick?.(row)}
            >
              {columns.map((column) => (
                <td key={column.key} className={cn('px-4 py-3 text-sm text-slate-700', column.className)}>
                  {column.render ? column.render(row, rowIndex) : String((row as Record<string, unknown>)[column.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {pagination && pagination.totalPages > 1 && (
        <div className="px-4 py-3 border-t border-slate-200 flex items-center justify-between">
          <div className="text-sm text-slate-600">
            Showing page {pagination.currentPage} of {pagination.totalPages}
            {pagination.totalItems && ` (${pagination.totalItems} items)`}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage - 1)}
              disabled={pagination.currentPage === 1}
              className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>
            <button
              onClick={() => pagination.onPageChange(pagination.currentPage + 1)}
              disabled={pagination.currentPage === pagination.totalPages}
              className="px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
