import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { mockApi } from '../../services/mockApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Search, Filter, ChevronLeft, ChevronRight, Eye, ArrowLeft } from 'lucide-react';
import { formatDate, getInitials } from '../../utils';
import type { Student, QueryParams } from '../../types';

export const StudentListPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const classId = searchParams.get('classId') || '';
  const subjectId = searchParams.get('subjectId') || '';

  const [students, setStudents] = useState<Student[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [classInfo, setClassInfo] = useState<{ name: string; code: string } | null>(null);
  const [subjectInfo, setSubjectInfo] = useState<{ name: string; code: string } | null>(null);

  const [queryParams, setQueryParams] = useState<QueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'firstName',
    sortOrder: 'asc',
  });

  const fetchStudents = async () => {
    if (!classId) return;

    setIsLoading(true);
    try {
      const params: QueryParams = {
        ...queryParams,
        filters: {
          classId: classId,
          ...(subjectId && { subjectId }),
        },
      };

      const [studentsRes, classRes, subjectRes] = await Promise.all([
        mockApi.getStudents(params),
        classId ? mockApi.getClassById(classId) : Promise.resolve({ success: false }),
        subjectId ? mockApi.getSubjectById(subjectId) : Promise.resolve({ success: false }),
      ]);

      if (studentsRes.success && studentsRes.data) {
        setStudents(studentsRes.data.data);
        setTotalItems(studentsRes.data.total);
        setTotalPages(studentsRes.data.totalPages);
      } else {
        error('Error', studentsRes.message || 'Failed to fetch students');
      }

      if (classRes.success && classRes.data) {
        setClassInfo({ name: classRes.data.name, code: classRes.data.code });
      }

      if (subjectRes.success && subjectRes.data) {
        setSubjectInfo({ name: subjectRes.data.name, code: subjectRes.data.code });
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [queryParams, classId, subjectId, error]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQueryParams(prev => ({ ...prev, search: e.target.value, page: 1 }));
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

  const handleViewStudent = (student: Student) => {
    navigate(`/faculty/student/${student.id}`);
  };

  const handleMarkAttendance = () => {
    navigate(`/faculty/mark-attendance?classId=${classId}&subjectId=${subjectId}`);
  };

  const handleEnterMarks = () => {
    navigate(`/faculty/enter-marks?classId=${classId}&subjectId=${subjectId}`);
  };

  const goBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Students</h1>
            <p className="text-slate-500 mt-1">Loading students...</p>
          </div>
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 h-96" />
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={goBack} className="hidden sm:flex">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Students</h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
              {classInfo && (
                <>
                  <Badge variant="secondary">{classInfo.name} ({classInfo.code})</Badge>
                  <span>•</span>
                </>
              )}
              {subjectInfo && (
                <Badge variant="info">{subjectInfo.name} ({subjectInfo.code})</Badge>
              )}
              {!classInfo && !subjectInfo && <span>Select a class to view students</span>}
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="primary" onClick={handleMarkAttendance} leftIcon={<Search className="w-4 h-4" />}>
            Mark Attendance
          </Button>
          <Button variant="secondary" onClick={handleEnterMarks} leftIcon={<Search className="w-4 h-4" />}>
            Enter Marks
          </Button>
        </div>
      </div>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search by name, email, student ID..."
                value={queryParams.search}
                onChange={handleSearch}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Students Table */}
      <Card>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Search className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No students found</h3>
              <p className="text-slate-500">No students are enrolled in this class yet.</p>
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
                    <TableHead>Roll Number</TableHead>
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
                      <TableCell>{student.rollNumber}</TableCell>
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
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleViewStudent(student)}
                          aria-label="View student"
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                      Showing {((queryParams.page - 1) * queryParams.limit) + 1} to{' '}
                      {Math.min(queryParams.page * queryParams.limit, totalItems)} of {totalItems} students
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange(queryParams.page - 1)}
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
                        onClick={() => handlePageChange(queryParams.page + 1)}
                        disabled={queryParams.page === totalPages}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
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