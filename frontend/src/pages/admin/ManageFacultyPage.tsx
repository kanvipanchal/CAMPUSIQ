import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Search, Filter, Plus, Edit, Trash2, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, getInitials } from '../../utils';
import type { Department, Faculty, QueryParams } from '../../types';

const designations = [
  'Professor',
  'Associate Professor',
  'Assistant Professor',
  'Lecturer',
  'Senior Lecturer',
  'Visiting Faculty',
  'Adjunct Faculty',
  'Head of Department',
  'Dean',
];

export const ManageFacultyPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [queryParams, setQueryParams] = useState<QueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
  });

  const [filters, setFilters] = useState({
    department: '',
    designation: '',
    isActive: '',
  });

  const [selectedFaculty, setSelectedFaculty] = useState<Faculty | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    campusApi.getDepartments()
      .then(response => {
        if (!response.success || !response.data) throw new Error(response.message || 'Departments could not be loaded');
        setDepartments(response.data);
      })
      .catch(err => error('Unable to load departments', err instanceof Error ? err.message : 'An unexpected error occurred'));
  }, [error]);

  const fetchFaculty = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: QueryParams = {
        ...queryParams,
        filters: {
          department: filters.department || undefined,
          designation: filters.designation || undefined,
          isActive: filters.isActive ? filters.isActive === 'true' : undefined,
        },
      };

      const response = await campusApi.getFaculty(params);

      if (response.success && response.data) {
        setFaculty(response.data.data);
        setTotalItems(response.data.total);
        setTotalPages(response.data.totalPages);
      } else {
        error('Error', response.message || 'Failed to fetch faculty');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [queryParams, filters, error]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQueryParams(prev => ({ ...prev, search: e.target.value, page: 1 }));
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setQueryParams(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy: string) => {
    setQueryParams(prev => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (page: number) => {
    setQueryParams(prev => ({ ...prev, page }));
  };

  const handleView = (facultyMember: Faculty) => {
    navigate(`/admin/faculty/${facultyMember.id}`);
  };

  const handleEdit = (facultyMember: Faculty) => {
    navigate(`/admin/faculty/${facultyMember.id}/edit`);
  };

  const handleDelete = async () => {
    if (!selectedFaculty) return;

    setIsDeleting(true);
    try {
      const response = await campusApi.deleteFaculty(selectedFaculty.id);

      if (response.success) {
        success('Deleted', 'Faculty member deleted successfully');
        setIsDeleteModalOpen(false);
        setSelectedFaculty(null);
        fetchFaculty();
      } else {
        error('Error', response.message || 'Failed to delete faculty member');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (facultyMember: Faculty) => {
    try {
      const response = await campusApi.updateFaculty(facultyMember.id, { isActive: !facultyMember.isActive });

      if (response.success) {
        success('Updated', `Faculty ${facultyMember.isActive ? 'deactivated' : 'activated'} successfully`);
        fetchFaculty();
      } else {
        error('Error', response.message || 'Failed to update faculty status');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Faculty</h1>
          <p className="text-slate-500 mt-1">View and manage all faculty records</p>
        </div>
        <Button type="button" variant="primary" onClick={() => navigate('/admin/register-faculty')}>
          <Plus className="w-4 h-4 mr-2" />
          Register Faculty
        </Button>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search by name, email, employee ID..."
                value={queryParams.search}
                onChange={handleSearch}
                className="pl-10"
              />
            </div>

            {/* Filters */}
            <div className="flex flex-wrap gap-3">
              <Select
                label="Department"
                value={filters.department}
                onChange={(e) => handleFilterChange('department', e.target.value)}
                options={departments.map(department => ({ value: department.name, label: department.name }))}
                placeholder="All Departments"
                className="w-48"
              />
              <Select
                label="Designation"
                value={filters.designation}
                onChange={(e) => handleFilterChange('designation', e.target.value)}
                options={designations.map(d => ({ value: d, label: d }))}
                placeholder="All Designations"
                className="w-48"
              />
              <Select
                label="Status"
                value={filters.isActive}
                onChange={(e) => handleFilterChange('isActive', e.target.value)}
                options={[
                  { value: 'true', label: 'Active' },
                  { value: 'false', label: 'Inactive' },
                ]}
                placeholder="All Status"
                className="w-36"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Faculty Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center">
              <Spinner size="lg" className="mx-auto mb-4" />
              <p className="text-slate-500">Loading faculty...</p>
            </div>
          ) : faculty.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Search className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No faculty found</h3>
              <p className="text-slate-500">Try adjusting your search or filters, or register a new faculty member.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Faculty</TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort('employeeId')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Employee ID
                        {queryParams.sortBy === 'employeeId' && (
                          queryParams.sortOrder === 'asc' ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )
                        )}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort('department')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Department
                        {queryParams.sortBy === 'department' && (
                          queryParams.sortOrder === 'asc' ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Designation</TableHead>
                    <TableHead>Qualification</TableHead>
                    <TableHead>Experience</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {faculty.map((facultyMember) => (
                    <TableRow key={facultyMember.id} hover>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-medium">
                            {getInitials(facultyMember.firstName, facultyMember.lastName)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{facultyMember.firstName} {facultyMember.lastName}</p>
                            <p className="text-xs text-slate-500">{facultyMember.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm bg-slate-100 px-2 py-0.5 rounded">{facultyMember.employeeId}</code>
                      </TableCell>
                      <TableCell>{facultyMember.department}</TableCell>
                      <TableCell>
                        <Badge variant="info">{facultyMember.designation}</Badge>
                      </TableCell>
                      <TableCell>{facultyMember.qualification}</TableCell>
                      <TableCell>{facultyMember.experience} years</TableCell>
                      <TableCell>
                        <Badge variant={facultyMember.isActive ? 'success' : 'secondary'} dot>
                          {facultyMember.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(facultyMember)}
                            aria-label="View faculty"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(facultyMember)}
                            aria-label="Edit faculty"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedFaculty(facultyMember);
                              setIsDeleteModalOpen(true);
                            }}
                            aria-label="Delete faculty"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <TableFooter>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                      Showing {(((queryParams.page ?? 1) - 1) * (queryParams.limit ?? 10)) + 1} to{' '}
                      {Math.min((queryParams.page ?? 1) * (queryParams.limit ?? 10), totalItems)} of {totalItems} faculty
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange((queryParams.page ?? 1) - 1)}
                        disabled={queryParams.page === 1}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="px-3 text-sm font-medium text-slate-700">
                        Page {queryParams.page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange((queryParams.page ?? 1) + 1)}
                        disabled={queryParams.page === totalPages}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </TableFooter>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Delete Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)}>
        <ModalHeader>
          <ModalTitle>Delete Faculty Member</ModalTitle>
          <ModalDescription>
            Are you sure you want to delete this faculty member? This action cannot be undone.
          </ModalDescription>
        </ModalHeader>
        {selectedFaculty && (
          <ModalContent>
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="font-medium text-slate-900">{selectedFaculty.firstName} {selectedFaculty.lastName}</p>
              <p className="text-sm text-slate-500">{selectedFaculty.employeeId} â€¢ {selectedFaculty.email}</p>
              <p className="text-sm text-slate-500">{selectedFaculty.designation} â€¢ {selectedFaculty.department}</p>
            </div>
          </ModalContent>
        )}
        <ModalFooter>
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={isDeleting}>
            Delete Faculty
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};

// Helper icons for sorting
const ChevronUp = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
  </svg>
);

const ChevronDown = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);
