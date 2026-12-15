import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Download, Award, BookOpen, TrendingUp, AlertCircle, CheckCircle, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatDate, formatRelativeTime, calculatePercentage, calculateGrade, exportToCSV } from '../../utils';
import type { MarksReport, Subject, Class, QueryParams, Student } from '../../types';

export const AcademicHistoryPage = () => {
  const { user } = useAuth();
  const { success, error } = useToast();
  const [marksRecords, setMarksRecords] = useState<MarksReport[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [student, setStudent] = useState<Student | null>(null);
  const [semesterStats, setSemesterStats] = useState<Record<number, {
    totalMarks: number;
    maxMarks: number;
    averagePercentage: number;
    totalCredits: number;
    earnedCredits: number;
    gpa: number;
    subjects: number;
    passed: number;
    failed: number;
  }>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [activeTab, setActiveTab] = useState<'all' | 'semester' | 'subject'>('all');
  const [selectedSemester, setSelectedSemester] = useState<number>(1);

  const [queryParams, setQueryParams] = useState<QueryParams>({
    page: 1,
    limit: 20,
    search: '',
    sortBy: 'examDate',
    sortOrder: 'desc',
    filters: {},
  });

  const [filters, setFilters] = useState({
    subjectId: '',
    classId: '',
    examType: '',
    grade: '',
    semester: '',
    dateFrom: '',
    dateTo: '',
  });

  const fetchAllData = useCallback(async () => {
    setIsLoading(true);
    try {
      if (!user) return;
      const [studentRes, subjectsRes, classRes, marksRes] = await Promise.all([
        campusApi.getMyProfile(user.id),
        campusApi.getMySubjects(user.id),
        campusApi.getMyClass(user.id),
        campusApi.getMyStudentMarks(user.id),
      ]);

      if (studentRes.success && studentRes.data) {
        setStudent(studentRes.data);
        setSelectedSemester(studentRes.data.semester);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
      if (classRes.success && classRes.data) {
        setClasses([classRes.data]);
      }
      if (marksRes.success && marksRes.data) {
        setMarksRecords(marksRes.data);
        // Calculate semester-wise stats
        const stats: Record<number, typeof semesterStats[number]> = {};
        marksRes.data.forEach(record => {
          const sem = record.subject?.semester || 1;
          if (!stats[sem]) {
            stats[sem] = {
              totalMarks: 0,
              maxMarks: 0,
              averagePercentage: 0,
              totalCredits: 0,
              earnedCredits: 0,
              gpa: 0,
              subjects: 0,
              passed: 0,
              failed: 0,
            };
          }
          const percentage = calculatePercentage(record.marksObtained, record.maxMarks);
          const grade = calculateGrade(percentage);
          const isPass = percentage >= (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40);

          stats[sem].totalMarks += record.marksObtained;
          stats[sem].maxMarks += record.maxMarks;
          stats[sem].totalCredits += record.subject?.credits || 0;
          stats[sem].subjects += 1;
          if (isPass) {
            stats[sem].passed += 1;
            stats[sem].earnedCredits += record.subject?.credits || 0;
          } else {
            stats[sem].failed += 1;
          }
        });

        // Calculate averages and GPA
        Object.keys(stats).forEach(key => {
          const sem = parseInt(key);
          const s = stats[sem];
          s.averagePercentage = s.maxMarks > 0 ? (s.totalMarks / s.maxMarks) * 100 : 0;
          // GPA calculation (simplified - based on average percentage)
          if (s.averagePercentage >= 90) s.gpa = 10;
          else if (s.averagePercentage >= 80) s.gpa = 9;
          else if (s.averagePercentage >= 70) s.gpa = 8;
          else if (s.averagePercentage >= 60) s.gpa = 7;
          else if (s.averagePercentage >= 50) s.gpa = 6;
          else if (s.averagePercentage >= 40) s.gpa = 5;
          else s.gpa = 0;
        });
        setSemesterStats(stats);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch academic history');
    } finally {
      setIsLoading(false);
    }
  }, [error]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);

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
      if (!user) return;
      const response = await campusApi.getMyStudentMarks(user.id);

      if (response.success && response.data) {
        if (format === 'csv') {
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Semester: record.subject?.semester,
            Subject: record.subject?.name,
            'Subject Code': record.subject?.code,
            Credits: record.subject?.credits,
            Class: record.class?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
            'Published At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `academic-history-${formatDate(new Date())}`);
          success('Success', 'Academic history exported to CSV');
        } else {
          success('Info', 'PDF export requires additional library. CSV exported instead.');
          const csvData = response.data.map(record => ({
            Exam: record.exam?.name,
            'Exam Date': record.exam?.date ? formatDate(record.exam.date) : '',
            'Exam Type': record.exam?.type,
            Semester: record.subject?.semester,
            Subject: record.subject?.name,
            'Subject Code': record.subject?.code,
            Credits: record.subject?.credits,
            Class: record.class?.name,
            Obtained: record.marksObtained,
            'Max Marks': record.maxMarks,
            Percentage: calculatePercentage(record.marksObtained, record.maxMarks).toFixed(1) + '%',
            Grade: calculateGrade(calculatePercentage(record.marksObtained, record.maxMarks)),
            Status: calculatePercentage(record.marksObtained, record.maxMarks) >=
              (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40) ? 'Pass' : 'Fail',
            'Published At': formatDate(record.createdAt),
          }));
          exportToCSV(csvData, `academic-history-${formatDate(new Date())}`);
        }
      }
    } catch (err) {
      error('Error', 'Failed to export academic history');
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

  // Filter marks by semester for semester view
  const getFilteredMarks = () => {
    if (activeTab === 'semester') {
      return marksRecords.filter(r => r.subject?.semester === selectedSemester);
    }
    if (activeTab === 'subject') {
      // Group by subject - show latest marks per subject
      const subjectMap = new Map<string, MarksReport>();
      marksRecords.forEach(record => {
        const subjectId = record.subject?.id || '';
        if (!subjectMap.has(subjectId) || new Date(record.exam?.date || 0) > new Date(subjectMap.get(subjectId)?.exam?.date || 0)) {
          subjectMap.set(subjectId, record);
        }
      });
      return Array.from(subjectMap.values());
    }
    return marksRecords;
  };

  const filteredMarks = getFilteredMarks();
  const semesters: number[] = [...new Set(marksRecords.map(r => r.subject?.semester).filter((s): s is number => typeof s === 'number'))].sort((a, b) => (a ?? 0) - (b ?? 0));

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Academic History</h1>
            <p className="text-slate-500 mt-1">View your complete academic performance across semesters</p>
          </div>
        </div>
        <Card className="animate-pulse"><CardContent className="p-6 h-96" /></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Academic History</h1>
          <p className="text-slate-500 mt-1">View your complete academic performance across semesters</p>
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

      {/* Tabs */}
      <Card>
        <CardContent className="p-2">
          <div className="flex gap-2" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === 'all'}
              onClick={() => setActiveTab('all')}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'all'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Records
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'semester'}
              onClick={() => setActiveTab('semester')}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'semester'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              By Semester
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'subject'}
              onClick={() => setActiveTab('subject')}
              className={`flex-1 py-2 px-4 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'subject'
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              By Subject
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Semester Selector (when semester tab is active) */}
      {activeTab === 'semester' && semesters.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <label className="text-sm font-medium text-slate-700">Select Semester:</label>
              <Select
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(parseInt(e.target.value))}
                className="w-48"
                options={semesters.map(s => ({ value: String(s), label: `Semester ${s}` }))}
              />
              {semesterStats[selectedSemester] && (
                <div className="flex flex-wrap gap-4 ml-auto text-sm">
                  <span className="text-slate-600">Avg: <span className="font-semibold text-primary-600">{semesterStats[selectedSemester].averagePercentage.toFixed(1)}%</span></span>
                  <span className="text-slate-600">GPA: <span className="font-semibold text-green-600">{semesterStats[selectedSemester].gpa.toFixed(1)}</span></span>
                  <span className="text-slate-600">Credits: <span className="font-semibold">{semesterStats[selectedSemester].earnedCredits}/{semesterStats[selectedSemester].totalCredits}</span></span>
                  <span className="text-slate-600">Passed: <span className="font-semibold text-green-600">{semesterStats[selectedSemester].passed}</span></span>
                  <span className="text-slate-600">Failed: <span className="font-semibold text-red-600">{semesterStats[selectedSemester].failed}</span></span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Semester Summary Cards */}
      {Object.keys(semesterStats).length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {semesters.map(sem => {
            const stats = semesterStats[sem];
            return (
              <Card key={sem} className={activeTab === 'semester' && selectedSemester === sem ? 'ring-2 ring-primary-500' : ''}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500">Semester {sem}</p>
                      <p className="text-2xl font-bold text-slate-900">{stats.averagePercentage.toFixed(1)}%</p>
                    </div>
                    <div className="text-right">
                      <p className="text-2xl font-bold text-primary-600">GPA: {stats.gpa.toFixed(1)}</p>
                      <p className="text-xs text-slate-500">{stats.earnedCredits}/{stats.totalCredits} Credits</p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center gap-4 text-xs text-slate-600">
                    <span className="flex items-center gap-1 text-green-600">
                      <CheckCircle className="w-3 h-3" />
                      {stats.passed} Passed
                    </span>
                    <span className="flex items-center gap-1 text-red-600">
                      <AlertCircle className="w-3 h-3" />
                      {stats.failed} Failed
                    </span>
                    <span className="flex items-center gap-1 text-primary-600">
                      <BookOpen className="w-3 h-3" />
                      {stats.subjects} Subjects
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Marks Table */}
      <Card>
        <CardContent className="p-0">
          {filteredMarks.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No published academic results</h3>
              <p className="text-slate-500">Your academic history will appear after faculty enter and publish your marks.</p>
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
                    <TableHead>Sem</TableHead>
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
                    <TableHead>Credits</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead className="text-right">Obtained / Max</TableHead>
                    <TableHead className="text-center">%</TableHead>
                    <TableHead className="text-center">Grade</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMarks.map((record) => {
                    const percentage = calculatePercentage(record.marksObtained, record.maxMarks);
                    const grade = calculateGrade(percentage);
                    const isPass = percentage >= (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40);

                    return (
                      <TableRow key={record.id} hover>
                        <TableCell className="font-medium">{record.exam?.name}</TableCell>
                        <TableCell>{record.exam?.date ? formatDate(record.exam.date) : '-'}</TableCell>
                        <TableCell className="text-center font-medium">
                          <Badge variant="info" className="text-xs">Sem {record.subject?.semester}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs capitalize">{record.exam?.type}</Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium text-slate-900">{record.subject?.name}</p>
                            <p className="text-xs text-slate-500">{record.subject?.code}</p>
                          </div>
                        </TableCell>
                        <TableCell className="text-center">
                          <Badge variant="outline" className="text-xs">{record.subject?.credits}</Badge>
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
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </>
          )}
        </CardContent>
      </Card>

      {/* Overall Summary */}
      {activeTab === 'all' && Object.keys(semesterStats).length > 0 && (
        <Card className="bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Overall Academic Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-primary-600">
                  {Object.values(semesterStats).reduce((sum, s) => sum + s.totalMarks, 0) / Object.values(semesterStats).reduce((sum, s) => sum + s.maxMarks, 1) * 100 || 0}
                </p>
                <p className="text-sm text-slate-500">Overall Percentage</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-green-600">
                  {(Object.values(semesterStats).reduce((sum, s) => sum + s.gpa, 0) / Object.keys(semesterStats).length || 0).toFixed(2)}
                </p>
                <p className="text-sm text-slate-500">Overall GPA</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-blue-600">
                  {Object.values(semesterStats).reduce((sum, s) => sum + s.earnedCredits, 0)}
                </p>
                <p className="text-sm text-slate-500">Total Credits Earned</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-purple-600">
                  {Object.values(semesterStats).reduce((sum, s) => sum + s.subjects, 0)}
                </p>
                <p className="text-sm text-slate-500">Total Subjects</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-green-600">
                  {Object.values(semesterStats).reduce((sum, s) => sum + s.passed, 0)}
                </p>
                <p className="text-sm text-slate-500">Exams Passed</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg">
                <p className="text-3xl font-bold text-red-600">
                  {Object.values(semesterStats).reduce((sum, s) => sum + s.failed, 0)}
                </p>
                <p className="text-sm text-slate-500">Exams Failed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};