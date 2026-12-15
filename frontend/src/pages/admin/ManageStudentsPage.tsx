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
import { Search, Filter, Plus, Edit, Trash2, Eye, MoreVertical, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, getInitials } from '../../utils';
import type { Department, Student, QueryParams } from '../../types';

export const ManageStudentsPage = () => {
  const navigate = useNavigate();
  const { success, error, warning } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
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
    semester: '',
    batch: '',
    isActive: '',
  });

  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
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

  const fetchStudents = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: QueryParams = {
        ...queryParams,
        filters: {
          department: filters.department || undefined,
          semester: filters.semester ? parseInt(filters.semester) : undefined,
          batch: filters.batch || undefined,
          isActive: filters.isActive ? filters.isActive === 'true' : undefined,
        },
      };

      const response = await campusApi.getStudents(params);

      if (response.success && response.data) {
        setStudents(response.data.data);
        setTotalItems(response.data.total);
        setTotalPages(response.data.totalPages);
      } else {
        error('Error', response.message || 'Failed to fetch students');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [queryParams, filters, error]);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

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

  const handleView = (student: Student) => {
    navigate(`/admin/students/${student.id}`);
  };

  const handleEdit = (student: Student) => {
    navigate(`/admin/students/${student.id}/edit`);
  };

  const handleDelete = async () => {
    if (!selectedStudent) return;

    setIsDeleting(true);
    try {
      const response = await campusApi.deleteStudent(selectedStudent.id);

      if (response.success) {
        success('Deleted', 'Student deleted successfully');
        setIsDeleteModalOpen(false);
        setSelectedStudent(null);
        fetchStudents();
      } else {
        error('Error', response.message || 'Failed to delete student');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (student: Student) => {
    try {
      const response = await campusApi.updateStudent(student.id, { isActive: !student.isActive });

      if (response.success) {
        success('Updated', `Student ${student.isActive ? 'deactivated' : 'activated'} successfully`);
        fetchStudents();
      } else {
        error('Error', response.message || 'Failed to update student status');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    }
  };

  const getSemesterOptions = () => {
    return Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }));
  };

  const getBatchOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) {
      const year = currentYear - i;
      years.push({ value: `${year}-${year + 4}`, label: `${year}-${year + 4}` });
    }
    return years;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Manage Students</h1>
          <p className="text-slate-500 mt-1">View and manage all student records</p>
        </div>
        <Button type="button" variant="primary" onClick={() => navigate('/admin/register-student')}>
          <Plus className="w-4 h-4 mr-2" />
          Register Student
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
                placeholder="Search by name, email, student ID..."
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
                label="Semester"
                value={filters.semester}
                onChange={(e) => handleFilterChange('semester', e.target.value)}
                options={getSemesterOptions()}
                placeholder="All Semesters"
                className="w-40"
              />
              <Select
                label="Batch"
                value={filters.batch}
                onChange={(e) => handleFilterChange('batch', e.target.value)}
                options={getBatchOptions()}
                placeholder="All Batches"
                className="w-40"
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

      {/* Students Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-8 text-center">
              <Spinner size="lg" className="mx-auto mb-4" />
              <p className="text-slate-500">Loading students...</p>
            </div>
          ) : students.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Search className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No students found</h3>
              <p className="text-slate-500">Try adjusting your search or filters, or register a new student.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort('studentId')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Student ID
                        {queryParams.sortBy === 'studentId' && (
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
                    <TableHead>Course</TableHead>
                    <TableHead>Semester</TableHead>
                    <TableHead>Batch</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
                    <TableRow key={student.id} hover>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">
                            {getInitials(student.firstName, student.lastName)}
                          </div>
                          <div>
                            <p className="font-medium text-slate-900">{student.firstName} {student.lastName}</p>
                            <p className="text-xs text-slate-500">{student.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm bg-slate-100 px-2 py-0.5 rounded">{student.studentId}</code>
                      </TableCell>
                      <TableCell>{student.department}</TableCell>
                      <TableCell>{student.class?.courseName || student.class?.name || 'â€”'}</TableCell>
                      <TableCell>
                        <Badge variant="info">Sem {student.semester}</Badge>
                      </TableCell>
                      <TableCell>{student.batch}</TableCell>
                      <TableCell>
                        <Badge variant={student.isActive ? 'success' : 'secondary'} dot>
                          {student.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleView(student)}
                            aria-label="View student"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(student)}
                            aria-label="Edit student"
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedStudent(student);
                              setIsDeleteModalOpen(true);
                            }}
                            aria-label="Delete student"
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
                      {Math.min((queryParams.page ?? 1) * (queryParams.limit ?? 10), totalItems)} of {totalItems} students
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
          <ModalTitle>Delete Student</ModalTitle>
          <ModalDescription>
            Are you sure you want to delete this student? This action cannot be undone.
          </ModalDescription>
        </ModalHeader>
        {selectedStudent && (
          <ModalContent>
            <div className="p-4 bg-slate-50 rounded-lg">
              <p className="font-medium text-slate-900">{selectedStudent.firstName} {selectedStudent.lastName}</p>
              <p className="text-sm text-slate-500">{selectedStudent.studentId} â€¢ {selectedStudent.email}</p>
            </div>
          </ModalContent>
        )}
        <ModalFooter>
          <Button variant="secondary" onClick={() => setIsDeleteModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={isDeleting}>
            Delete Student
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
