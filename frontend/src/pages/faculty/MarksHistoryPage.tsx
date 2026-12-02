import React, { useState, useEffect, useCallback } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Download, Filter, ChevronLeft, ChevronRight, Search, Award } from 'lucide-react';
import { formatDate, formatRelativeTime, calculatePercentage, calculateGrade, exportToCSV } from '../../utils';
import type { Marks, Subject, Class, QueryParams } from '../../types';

const EXAM_TYPES: Marks['examType'][] = ['MIDTERM', 'FINAL', 'QUIZ', 'ASSIGNMENT', 'PROJECT', 'PRACTICAL'];
const GRADES = ['A+', 'A', 'B+', 'B', 'C', 'D', 'F'];

export const MarksHistoryPage = () => {
  const { success, error } = useToast();
  const [marksRecords, setMarksRecords] = useState<Marks[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [queryParams, setQueryParams] = useState<QueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    filters: {},
  });

  const [filters, setFilters] = useState({
    subjectId: '',
    classId: '',
    examType: '',
    grade: '',
    dateFrom: '',
    dateTo: '',
  });

  const fetchSubjectsAndClasses = useCallback(async () => {
    try {
      const [subjectsRes, classesRes] = await Promise.all([
        campusApi.getMySubjects('current-faculty-id'),
        campusApi.getMyClasses('current-faculty-id'),
      ]);

      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
      if (classesRes.success && classesRes.data) {
        setClasses(classesRes.data);
      }
    } catch (err) {
      console.error('Failed to fetch subjects/classes:', err);
    }
  }, []);

  const fetchMarks = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: QueryParams & { subjectId?: string; classId?: string; examType?: string; grade?: string; dateFrom?: string; dateTo?: string } = {
        ...queryParams,
        ...(filters.subjectId && { subjectId: filters.subjectId }),
        ...(filters.classId && { classId: filters.classId }),
        ...(filters.examType && { examType: filters.examType }),
        ...(filters.grade && { grade: filters.grade }),
        ...(filters.dateFrom && { startDate: filters.dateFrom }),
        ...(filters.dateTo && { endDate: filters.dateTo }),
      };

      const response = await campusApi.getMarks(params);
      if (response.success && response.data) {
        setMarksRecords(response.data.data);
        setTotalItems(response.data.total);
        setTotalPages(response.data.totalPages);
      } else {
        error('Error', response.message || 'Failed to fetch marks records');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  }, [queryParams, filters, error]);

  useEffect(() => {
    fetchSubjectsAndClasses();
  }, [fetchSubjectsAndClasses]);

  useEffect(() => {
    fetchMarks();
  }, [fetchMarks]);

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

  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      const response = await campusApi.getMarks({
        ...queryParams,
        limit: 10000,
        ...(filters.subjectId && { subjectId: filters.subjectId }),
        ...(filters.classId && { classId: filters.classId }),
        ...(filters.examType && { examType: filters.examType }),
        ...(filters.grade && { grade: filters.grade }),
        ...(filters.dateFrom && { startDate: filters.dateFrom }),
        ...(filters.dateTo && { endDate: filters.dateTo }),
      });

      if (response.success && response.data) {
        if (format === 'csv') {
          const csvData = response.data.data.map(record => ({
            'Exam Type': record.examType,
            Student: `${record.student?.firstName} ${record.student?.lastName}`,
            'Student ID': record.student?.studentId,
            Class: record.class?.name,
            Subject: record.subject?.name,
            Obtained: record.obtainedMarks,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.obtainedMarks, record.maxMarks).toFixed(1) + '%',
            Grade: record.grade || calculateGrade(calculatePercentage(record.obtainedMarks, record.maxMarks)),
            Status: calculatePercentage(record.obtainedMarks, record.maxMarks) >= 40 ? 'Pass' : 'Fail',
            'Entered At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `marks-history-${formatDate(new Date())}`);
          success('Success', 'Marks history exported to CSV');
        } else {
          success('Info', 'PDF export requires additional library. CSV exported instead.');
          const csvData = response.data.data.map(record => ({
            'Exam Type': record.examType,
            Student: `${record.student?.firstName} ${record.student?.lastName}`,
            'Student ID': record.student?.studentId,
            Class: record.class?.name,
            Subject: record.subject?.name,
            Obtained: record.obtainedMarks,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.obtainedMarks, record.maxMarks).toFixed(1) + '%',
            Grade: record.grade || calculateGrade(calculatePercentage(record.obtainedMarks, record.maxMarks)),
            Status: calculatePercentage(record.obtainedMarks, record.maxMarks) >= 40 ? 'Pass' : 'Fail',
            'Entered At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `marks-history-${formatDate(new Date())}`);
        }
      }
    } catch (err) {
      error('Error', 'Failed to export marks history');
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': return 'text-green-600 bg-green-100';
      case 'A': return 'text-blue-600 bg-blue-100';
      case 'B+': return 'text-cyan-600 bg-cyan-100';
      case 'B': return 'text-emerald-600 bg-emerald-100';
      case 'C': return 'text-amber-600 bg-amber-100';
      case 'D': return 'text-orange-600 bg-orange-100';
      case 'F': return 'text-red-600 bg-red-100';
      default: return 'text-slate-600 bg-slate-100';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Marks History</h1>
            <p className="text-slate-500 mt-1">View and manage all marks records for your classes</p>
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
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Marks History</h1>
          <p className="text-slate-500 mt-1">View and manage all marks records for your classes</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handleExport('csv')} leftIcon={<Download className="w-4 h-4" />}>
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('pdf')} leftIcon={<Download className="w-4 h-4" />}>
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="w-5 h-5" />
            Filters
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Subject</label>
              <Select
                value={filters.subjectId}
                onChange={(e) => handleFilterChange('subjectId', e.target.value)}
                placeholder="All Subjects"
                options={subjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Class</label>
              <Select
                value={filters.classId}
                onChange={(e) => handleFilterChange('classId', e.target.value)}
                placeholder="All Classes"
                options={classes.map(c => ({ value: c.id, label: `${c.name} (${c.code})` }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Exam Type</label>
              <Select
                value={filters.examType}
                onChange={(e) => handleFilterChange('examType', e.target.value)}
                placeholder="All Types"
                options={EXAM_TYPES.map(t => ({ value: t, label: t }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
              <Select
                value={filters.grade}
                onChange={(e) => handleFilterChange('grade', e.target.value)}
                placeholder="All Grades"
                options={GRADES.map(g => ({ value: g, label: g }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date From</label>
              <Input
                type="date"
                value={filters.dateFrom}
                onChange={(e) => handleFilterChange('dateFrom', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Date To</label>
              <Input
                type="date"
                value={filters.dateTo}
                onChange={(e) => handleFilterChange('dateTo', e.target.value)}
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Search */}
      <Card>
        <CardContent className="p-6">
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <Input
              placeholder="Search by student name, ID, class, subject..."
              value={queryParams.search}
              onChange={handleSearch}
              className="pl-10"
            />
          </div>
        </CardContent>
      </Card>

      {/* Marks Table */}
      <Card>
        <CardContent className="p-0">
          {marksRecords.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No marks records found</h3>
              <p className="text-slate-500">Try adjusting your filters or search criteria.</p>
            </div>
          ) : (
            <>
              <Table
                columns={[
                  { key: 'examType', header: 'Exam Type', render: (record: Marks) => <span className="font-medium">{record.examType}</span> },
                  { key: 'student', header: 'Student', render: (record: Marks) => <span className="font-medium">{record.student?.firstName} {record.student?.lastName}</span> },
                  { key: 'studentId', header: 'Student ID', render: (record: Marks) => <code className="text-sm bg-slate-100 px-2 py-0.5 rounded">{record.student?.studentId}</code> },
                  { key: 'class', header: 'Class', render: (record: Marks) => <Badge variant="secondary" className="text-xs">{record.class?.name}</Badge> },
                  { key: 'subject', header: 'Subject', render: (record: Marks) => <Badge variant="info" className="text-xs">{record.subject?.name}</Badge> },
                  { key: 'marks', header: 'Obtained / Max', className: 'text-right', render: (record: Marks) => <span className="font-mono font-medium">{record.obtainedMarks} / {record.maxMarks}</span> },
                  { key: 'percentage', header: 'Percentage', render: (record: Marks) => <span className="font-mono font-medium">{calculatePercentage(record.obtainedMarks, record.maxMarks).toFixed(1)}%</span> },
                  { key: 'grade', header: 'Grade', render: (record: Marks) => {
                      const percentage = calculatePercentage(record.obtainedMarks, record.maxMarks);
                      const grade = record.grade || calculateGrade(percentage);
                      return <Badge className={getGradeColor(grade)}>{grade}</Badge>;
                    }
                  },
                  { key: 'status', header: 'Status', render: (record: Marks) => {
                      const percentage = calculatePercentage(record.obtainedMarks, record.maxMarks);
                      const isPass = percentage >= 40;
                      return <Badge variant={isPass ? 'success' : 'danger'} dot>{isPass ? 'Pass' : 'Fail'}</Badge>;
                    }
                  },
                  { key: 'createdAt', header: 'Entered At', render: (record: Marks) => <span className="text-sm text-slate-500">{formatRelativeTime(record.createdAt)}</span> },
                ]}
                data={marksRecords}
                keyExtractor={(record: Marks) => record.id}
                pagination={{
                  currentPage: queryParams.page || 1,
                  totalPages,
                  onPageChange: handlePageChange,
                  totalItems,
                }}
                sortConfig={{ key: queryParams.sortBy || 'createdAt', direction: queryParams.sortOrder || 'desc' }}
                onSort={handleSort}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};