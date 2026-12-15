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
import { Calendar, Download, Filter, ChevronLeft, ChevronRight, Search, Award, TrendingUp, AlertCircle, CheckCircle } from 'lucide-react';
import { formatDate, formatRelativeTime, calculatePercentage, calculateGrade, exportToCSV } from '../../utils';
import type { MarksReport, Subject, Class, QueryParams, Exam } from '../../types';

export const MarksPage = () => {
  const { success, error } = useToast();
  const [marksRecords, setMarksRecords] = useState<MarksReport[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [stats, setStats] = useState<{
    totalExams: number;
    averagePercentage: number;
    passedExams: number;
    failedExams: number;
    currentGPA: number | null;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [queryParams, setQueryParams] = useState<QueryParams>({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'examDate',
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

  const fetchSubjectsClassesExamsStats = useCallback(async () => {
    try {
      const [subjectsRes, classRes, examsRes, statsRes] = await Promise.all([
        campusApi.getMySubjects(),
        campusApi.getMyClass(),
        campusApi.getMyExams(),
        campusApi.getMyMarksStats(),
      ]);

      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
      if (classRes.success && classRes.data) {
        setClasses([classRes.data]);
      }
      if (examsRes.success && examsRes.data) {
        setExams(examsRes.data);
      }
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
    } catch (err) {
      console.error('Failed to fetch subjects/classes/exams/stats:', err);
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
          ...(filters.grade && { grade: filters.grade }),
          ...(filters.dateFrom && { dateFrom: filters.dateFrom }),
          ...(filters.dateTo && { dateTo: filters.dateTo }),
        },
      };

      const response = await campusApi.getMyStudentMarks(params);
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
    fetchSubjectsClassesExamsStats();
  }, [fetchSubjectsClassesExamsStats]);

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
      const response = await campusApi.getMyStudentMarks({
        ...queryParams,
        limit: 10000,
      });

      if (response.success && response.data) {
        if (format === 'csv') {
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Subject: record.subject?.name,
            'Subject Code': record.subject?.code,
            Class: record.class?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
            'Published At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `marks-${formatDate(new Date())}`);
          success('Success', 'Marks exported to CSV');
        } else {
          success('Info', 'PDF export requires additional library. CSV exported instead.');
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Subject: record.subject?.name,
            'Subject Code': record.subject?.code,
            Class: record.class?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
            'Published At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `marks-${formatDate(new Date())}`);
        }
      }
    } catch (err) {
      error('Error', 'Failed to export marks');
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
            <h1 className="text-2xl font-bold text-slate-900">My Marks</h1>
            <p className="text-slate-500 mt-1">View your marks, grades, and academic performance</p>
          </div>
        </div>
        <Card className="animate-pulse"><CardContent className="p-6 h-96" /></Card>
      </div>
    );
  }

  // Collect unique values for filters
  const examTypes = [...new Set(marksRecords.map(r => r.exam?.type).filter((t): t is string => Boolean(t)))];
  const grades = ['O', 'A+', 'A', 'B+', 'B', 'C', 'D', 'F'];
  const examsById = new Map<string, NonNullable<MarksReport['exam']>>();
  marksRecords.forEach(({ exam }) => {
    if (exam) examsById.set(exam.id, exam);
  });
  const uniqueExams = [...examsById.values()];

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Marks</h1>
          <p className="text-slate-500 mt-1">View your marks, grades, and academic performance</p>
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

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center text-primary-600">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Total Exams</p>
                <p className="text-2xl font-bold text-slate-900">{stats?.totalExams || marksRecords.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center text-green-600">
                <TrendingUp className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Avg Percentage</p>
                <p className="text-2xl font-bold text-green-600">{stats?.averagePercentage || 0}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Passed</p>
                <p className="text-2xl font-bold text-blue-600">{stats?.passedExams || marksRecords.filter(r => calculatePercentage(r.marksObtained, r.maxMarks) >= (r.exam?.passingMarks ? (r.exam.passingMarks / r.exam.maxMarks) * 100 : 40)).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 flex items-center justify-center text-red-600">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-500">Failed</p>
                <p className="text-2xl font-bold text-red-600">{stats?.failedExams || marksRecords.filter(r => calculatePercentage(r.marksObtained, r.maxMarks) < (r.exam?.passingMarks ? (r.exam.passingMarks / r.exam.maxMarks) * 100 : 40)).length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
          <CardContent className="p-6">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-primary-600 flex items-center justify-center text-white">
                <Award className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-medium text-primary-700">Current GPA</p>
                <p className="text-2xl font-bold text-primary-600">{stats?.currentGPA ?? 'N/A'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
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
                options={uniqueExams.map(e => ({ value: e.id, label: `${e.name} (${e.type}) - ${formatDate(e.date)}` }))}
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
              placeholder="Search by exam name, subject, class..."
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
              <h3 className="text-lg font-medium text-slate-900 mb-1">No published marks found</h3>
              <p className="text-slate-500">Marks appear here after faculty enter and publish them. Check your filters too.</p>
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
                    <TableHead>
                      <button
                        onClick={() => handleSort('examType')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Type
                        {queryParams.sortBy === 'examType' && (
                          queryParams.sortOrder === 'asc' ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                          )
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead className="text-right">Obtained / Max</TableHead>
                    <TableHead className="text-center">Percentage</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead>Published At</TableHead>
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
                        <TableCell>
                          <Badge variant="info" className="text-xs capitalize">{record.exam?.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-slate-900">{record.subject?.name}</p>
                            <p className="text-xs text-slate-500">{record.subject?.code}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">{record.class?.name}</Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono font-medium">{record.marksObtained} / {record.maxMarks}</TableCell>
                        <TableCell className="text-center font-mono font-medium">{percentage.toFixed(1)}%</TableCell>
                        <TableCell className="text-center">
                          <Badge className={getGradeColor(grade)}>{grade}</Badge>
                        </TableCell>
                        <TableCell className="text-center">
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
                      Showing {(((queryParams.page ?? 1) - 1) * (queryParams.limit ?? 10)) + 1} to{' '}
                      {Math.min((queryParams.page ?? 1) * (queryParams.limit ?? 10), totalItems)} of {totalItems} records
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
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};