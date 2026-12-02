import React, { useState, useEffect, useCallback } from 'react';
import { mockApi } from '../../services/mockApi';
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
    examId: '',
    examType: '',
    grade: '',
    dateFrom: '',
    dateTo: '',
  });

  const fetchSubjectsAndClasses = useCallback(async () => {
    try {
      const [subjectsRes, classesRes] = await Promise.all([
        mockApi.getMySubjects(),
        mockApi.getMyClasses(),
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
      const params: QueryParams = {
        ...queryParams,
        filters: {
          ...queryParams.filters,
          ...(filters.subjectId && { subjectId: filters.subjectId }),
          ...(filters.classId && { classId: filters.classId }),
          ...(filters.examId && { examId: filters.examId }),
          ...(filters.examType && { examType: filters.examType }),
          ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
          ...(filters.dateTo && { dateTo: filters.dateTo }),
        },
      };

      const response = await mockApi.getMyMarks(params);
      if (response.success && response.data) {
        setMarksRecords(response.data);
        setTotalItems(response.total);
        setTotalPages(response.totalPages);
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
      const response = await mockApi.getMyMarks({
        ...queryParams,
        limit: 10000,
      });

      if (response.success && response.data) {
        if (format === 'csv') {
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Student: `${record.student?.firstName} ${record.student?.lastName}`,
            'Student ID': record.student?.studentId,
            Class: record.class?.name,
            Subject: record.subject?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
            'Entered At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `marks-history-${formatDate(new Date())}`);
          success('Success', 'Marks history exported to CSV');
        } else {
          success('Info', 'PDF export requires additional library. CSV exported instead.');
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Student: `${record.student?.firstName} ${record.student?.lastName}`,
            'Student ID': record.student?.studentId,
            Class: record.class?.name,
            Subject: record.subject?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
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
      case 'O': return 'text-purple-600 bg-purple-100';
      case 'A+': return 'text-blue-600 bg-blue-100';
      case 'A': return 'text-cyan-600 bg-cyan-100';
      case 'B+': return 'text-green-600 bg-green-100';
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

  // Collect unique exam types from marks records
  const examTypes = [...new Set(marksRecords.map(r => r.exam?.type).filter(Boolean))];
  const grades = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
  const exams = [...new Map(marksRecords.map(r => [r.exam?.id, r.exam]).filter(([k]) => k)).values()];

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
              <label className="block text-sm font-medium text-slate-700 mb-1">Exam</label>
              <Select
                value={filters.examId}
                onChange={(e) => handleFilterChange('examId', e.target.value)}
                placeholder="All Exams"
                options={exams.map(e => ({ value: e.id, label: `${e.name} (${e.type}) - ${formatDate(e.date)}` }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Exam Type</label>
              <Select
                value={filters.examType}
                onChange={(e) => handleFilterChange('examType', e.target.value)}
                placeholder="All Types"
                options={examTypes.map(t => ({ value: t, label: t.charAt(0).toUpperCase() + t.slice(1) }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Grade</label>
              <Select
                value={filters.grade}
                onChange={(e) => handleFilterChange('grade', e.target.value)}
                placeholder="All Grades"
                options={grades.map(g => ({ value: g, label: g }))}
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
              placeholder="Search by student name, ID, exam, class, subject..."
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
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <button
                        onClick={() => handleSort('examName')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Exam
                        {queryParams.sortBy === 'examName' && (
                          queryParams.sortOrder === 'asc' ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                          )
                        )}
                      </button>
                    </TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort('examDate')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Date
                        {queryParams.sortBy === 'examDate' && (
                          queryParams.sortOrder === 'asc' ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                          )
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Student</TableHead>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead className="text-right">Obtained / Max</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Entered At</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marksRecords.map((record) => {
                    const percentage = calculatePercentage(record.marksObtained, record.maxMarks);
                    const grade = calculateGrade(percentage);
                    const isPass = percentage >= (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40);

                    return (
                      <TableRow key={record.id} hover>
                        <TableCell className="font-medium">{record.exam?.name}</TableCell>
                        <TableCell>{record.exam?.date ? formatDate(record.exam.date) : '-'}</TableCell>
                        <TableCell className="font-medium">{record.student?.firstName} {record.student?.lastName}</TableCell>
                        <TableCell>
                          <code className="text-sm bg-slate-100 px-2 py-0.5 rounded">{record.student?.studentId}</code>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">{record.class?.name}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="info" className="text-xs">{record.subject?.name}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">{record.marksObtained} / {record.maxMarks}</TableCell>
                        <TableCell className="font-mono font-medium">{percentage.toFixed(1)}%</TableCell>
                        <TableCell>
                          <Badge className={getGradeColor(grade)}>{grade}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={isPass ? 'success' : 'danger'} dot>{isPass ? 'Pass' : 'Fail'}</Badge>
                        </TableCell>
                        <TableCell className="text-sm text-slate-500">{formatRelativeTime(record.createdAt)}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                      Showing {((queryParams.page - 1) * queryParams.limit) + 1} to{' '}
                      {Math.min(queryParams.page * queryParams.limit, totalItems)} of {totalItems} records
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