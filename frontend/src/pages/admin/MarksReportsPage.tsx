import React, { useState, useEffect, useCallback } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Download, Filter, BarChart2, Award, TrendingUp, AlertTriangle, FileText } from 'lucide-react';
import { downloadBlob, getGrade } from '../../utils';
import type { Class, MarksReport, Subject } from '../../types';

interface MarksReportData {
  summary: {
    totalStudents: number;
    totalSubjects: number;
    averagePercentage: number;
    passCount: number;
    failCount: number;
    pendingPublish: number;
  };
  classWise: Array<{
    classId: string;
    className: string;
    classCode: string;
    totalStudents: number;
    totalSubjects: number;
    averagePercentage: number;
    passPercentage: number;
    topPerformer: string;
  }>;
  studentWise: Array<{
    studentId: string;
    studentName: string;
    studentIdNumber: string;
    className: string;
    totalSubjects: number;
    averagePercentage: number;
    passed: number;
    failed: number;
    status: 'PASS' | 'FAIL' | 'AT RISK';
  }>;
  subjectWise: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    totalStudents: number;
    averagePercentage: number;
    passPercentage: number;
    highestMarks: number;
    lowestMarks: number;
  }>;
  examWise: Array<{
    examType: string;
    totalStudents: number;
    averagePercentage: number;
    passPercentage: number;
    highestPercentage: number;
  }>;
  gradeDistribution: Array<{
    grade: string;
    count: number;
    percentage: number;
  }>;
}

const marksPercentage = (mark: MarksReport) => (
  Number.isFinite(mark.percentage)
    ? mark.percentage
    : mark.maxMarks > 0 ? (mark.obtainedMarks / mark.maxMarks) * 100 : 0
);

const isPassingMark = (mark: MarksReport) => {
  const passingPercentage = mark.exam?.passingMarks && mark.exam.maxMarks > 0
    ? (mark.exam.passingMarks / mark.exam.maxMarks) * 100
    : 40;
  return marksPercentage(mark) >= passingPercentage;
};

function groupMarks(records: MarksReport[], getKey: (mark: MarksReport) => string) {
  const groups = new Map<string, MarksReport[]>();
  records.forEach(mark => {
    const key = getKey(mark);
    const group = groups.get(key);
    if (group) group.push(mark);
    else groups.set(key, [mark]);
  });
  return groups;
}

function transformMarksReportData(records: MarksReport[]): MarksReportData {
  const classKey = (mark: MarksReport) => mark.class?.id ?? mark.student?.classId ?? 'unknown';
  const studentKey = (mark: MarksReport) => mark.studentId || mark.student?.id || 'unknown';
  const subjectKey = (mark: MarksReport) => mark.subjectId || mark.subject?.id || 'unknown';
  const average = (marks: MarksReport[]) => (
    marks.length ? marks.reduce((sum, mark) => sum + marksPercentage(mark), 0) / marks.length : 0
  );
  const classGroups = groupMarks(records, classKey);
  const studentGroups = groupMarks(records, studentKey);
  const subjectGroups = groupMarks(records, subjectKey);
  const examGroups = groupMarks(records, mark => mark.examType || 'Unknown');
  const gradeGroups = groupMarks(records, mark => mark.grade || getGrade(mark.obtainedMarks, mark.maxMarks));
  const highestPercentage = (marks: MarksReport[]) => marks.reduce(
    (highest, mark) => Math.max(highest, marksPercentage(mark)), 0
  );
  const lowestPercentage = (marks: MarksReport[]) => marks.reduce(
    (lowest, mark) => Math.min(lowest, marksPercentage(mark)), 100
  );

  const classWise = Array.from(classGroups, ([classId, marks]) => {
    const classStudents = groupMarks(marks, studentKey);
    const topPerformer = Array.from(classStudents.values())
      .sort((left, right) => average(right) - average(left))[0]?.[0];
    const passingCount = marks.filter(isPassingMark).length;
    return {
      classId,
      className: marks[0].class?.name ?? marks[0].student?.class?.name ?? 'Unknown Class',
      classCode: marks[0].class?.code ?? marks[0].student?.class?.code ?? '',
      totalStudents: classStudents.size,
      totalSubjects: new Set(marks.map(subjectKey)).size,
      averagePercentage: average(marks),
      passPercentage: marks.length ? (passingCount / marks.length) * 100 : 0,
      topPerformer: topPerformer?.student
        ? `${topPerformer.student.firstName} ${topPerformer.student.lastName}`.trim()
        : 'N/A',
    };
  });

  const studentWise = Array.from(studentGroups, ([studentId, marks]) => {
    const passed = marks.filter(isPassingMark).length;
    const failed = marks.length - passed;
    const averagePercentage = average(marks);
    const status: MarksReportData['studentWise'][number]['status'] =
      averagePercentage >= 40 ? 'PASS' : passed > 0 ? 'AT RISK' : 'FAIL';
    return {
      studentId,
      studentName: `${marks[0].student?.firstName ?? ''} ${marks[0].student?.lastName ?? ''}`.trim() || 'Unknown Student',
      studentIdNumber: marks[0].student?.rollNumber || marks[0].student?.studentId || studentId,
      className: marks[0].class?.name ?? marks[0].student?.class?.name ?? 'Unknown Class',
      totalSubjects: new Set(marks.map(subjectKey)).size,
      averagePercentage,
      passed,
      failed,
      status,
    };
  });

  const subjectWise = Array.from(subjectGroups, ([subjectId, marks]) => ({
    subjectId,
    subjectName: marks[0].subject?.name ?? 'Unknown Subject',
    subjectCode: marks[0].subject?.code ?? '',
    totalStudents: new Set(marks.map(studentKey)).size,
    averagePercentage: average(marks),
    passPercentage: marks.length ? (marks.filter(isPassingMark).length / marks.length) * 100 : 0,
    highestMarks: highestPercentage(marks),
    lowestMarks: lowestPercentage(marks),
  }));

  const examWise = Array.from(examGroups, ([examType, marks]) => ({
    examType,
    totalStudents: new Set(marks.map(studentKey)).size,
    averagePercentage: average(marks),
    passPercentage: marks.length ? (marks.filter(isPassingMark).length / marks.length) * 100 : 0,
    highestPercentage: highestPercentage(marks),
  }));

  const gradeDistribution = Array.from(gradeGroups, ([grade, marks]) => ({
    grade,
    count: marks.length,
    percentage: records.length ? (marks.length / records.length) * 100 : 0,
  }));
  const passingCount = records.filter(isPassingMark).length;

  return {
    summary: {
      totalStudents: new Set(records.map(studentKey)).size,
      totalSubjects: new Set(records.map(subjectKey)).size,
      averagePercentage: average(records),
      passCount: passingCount,
      failCount: records.length - passingCount,
      pendingPublish: records.filter(mark => !mark.isPublished).length,
    },
    classWise,
    studentWise,
    subjectWise,
    examWise,
    gradeDistribution,
  };
}

export const MarksReportsPage = () => {
  const { success, error } = useToast();
  const [reportData, setReportData] = useState<MarksReportData | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    classId: '',
    subjectId: '',
    examType: '',
    academicYear: '',
    semester: '',
    isPublished: '',
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'class-wise' | 'student-wise' | 'subject-wise' | 'exam-wise' | 'grades'>('overview');
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const marksReportParams = {
        classId: filters.classId || undefined,
        subjectId: filters.subjectId || undefined,
        examType: filters.examType || undefined,
        academicYear: filters.academicYear || undefined,
        semester: filters.semester ? Number(filters.semester) : undefined,
        isPublished: filters.isPublished === '' ? undefined : filters.isPublished === 'true',
      };

      const [reportRes, classesRes, subjectsRes] = await Promise.all([
        campusApi.getMarksReport(marksReportParams),
        campusApi.getClasses({ limit: 100, filters: { isActive: true } }),
        campusApi.getSubjects({ limit: 200, filters: { isActive: true } }),
      ]);

      if (!reportRes.success || !reportRes.data) {
        throw new Error(reportRes.message || 'Failed to fetch marks report');
      }
      setReportData(transformMarksReportData(reportRes.data));
      if (classesRes.success && classesRes.data) {
        setClasses(classesRes.data.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch marks report');
    } finally {
      setIsLoading(false);
    }
  }, [filters, error]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async (type: 'csv' | 'pdf') => {
    try {
      const response = await campusApi.exportMarksReport({
        classId: filters.classId || undefined,
        subjectId: filters.subjectId || undefined,
        examType: filters.examType || undefined,
        academicYear: filters.academicYear || undefined,
        semester: filters.semester || undefined,
        isPublished: filters.isPublished === '' ? undefined : filters.isPublished === 'true',
        format: type,
      });

      downloadBlob(response.data, `marks-report-${new Date().toISOString().split('T')[0]}.${type}`);
      success('Exported', `Marks report exported as ${type.toUpperCase()}`);
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to export report');
    }
  };

  const getAcademicYearOptions = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 5; i++) {
      const year = currentYear - i;
      years.push({ value: `${year}-${year + 1}`, label: `${year}-${year + 1}` });
    }
    return years;
  };

  const getSemesterOptions = () => {
    return Array.from({ length: 8 }, (_, i) => ({ value: String(i + 1), label: `Semester ${i + 1}` }));
  };

  const getExamTypeOptions = () => {
    return [
      { value: 'MIDTERM', label: 'Midterm' },
      { value: 'FINAL', label: 'Final' },
      { value: 'QUIZ', label: 'Quiz' },
      { value: 'ASSIGNMENT', label: 'Assignment' },
      { value: 'PROJECT', label: 'Project' },
      { value: 'PRACTICAL', label: 'Practical' },
    ];
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PASS': return 'success';
      case 'AT RISK': return 'warning';
      case 'FAIL': return 'danger';
      default: return 'secondary';
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'A+': case 'A': return 'success';
      case 'B+': case 'B': return 'info';
      case 'C+': case 'C': return 'warning';
      case 'D': return 'secondary';
      case 'F': return 'danger';
      default: return 'secondary';
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Marks Reports</h1>
            <p className="text-slate-500 mt-1">View and analyze marks data</p>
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
          <h1 className="text-2xl font-bold text-slate-900">Marks Reports</h1>
          <p className="text-slate-500 mt-1">View and analyze marks data across classes, students, and subjects</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => handleExport('csv')}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button variant="outline" onClick={() => handleExport('pdf')}>
            <Download className="w-4 h-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4 items-end">
            <Select
              label="Class"
              value={filters.classId}
              onChange={(e) => handleFilterChange('classId', e.target.value)}
              options={classes.map(c => ({ value: c.id, label: `${c.name} (${c.code})` }))}
              placeholder="All Classes"
              className="w-full sm:w-64"
            />
            <Select
              label="Subject"
              value={filters.subjectId}
              onChange={(e) => handleFilterChange('subjectId', e.target.value)}
              options={subjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
              placeholder="All Subjects"
              className="w-full sm:w-64"
            />
            <Select
              label="Exam Type"
              value={filters.examType}
              onChange={(e) => handleFilterChange('examType', e.target.value)}
              options={getExamTypeOptions()}
              placeholder="All Exam Types"
              className="w-full sm:w-44"
            />
            <Select
              label="Academic Year"
              value={filters.academicYear}
              onChange={(e) => handleFilterChange('academicYear', e.target.value)}
              options={getAcademicYearOptions()}
              placeholder="All Years"
              className="w-full sm:w-48"
            />
            <Select
              label="Semester"
              value={filters.semester}
              onChange={(e) => handleFilterChange('semester', e.target.value)}
              options={getSemesterOptions()}
              placeholder="All Semesters"
              className="w-full sm:w-40"
            />
            <Select
              label="Published"
              value={filters.isPublished}
              onChange={(e) => handleFilterChange('isPublished', e.target.value)}
              options={[
                { value: 'true', label: 'Published' },
                { value: 'false', label: 'Draft' },
              ]}
              placeholder="All Status"
              className="w-full sm:w-36"
            />
            <Button variant="primary" onClick={fetchReport}>
              <Filter className="w-4 h-4 mr-2" />
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      {reportData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Students</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.totalStudents}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                  <Award className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Subjects</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.totalSubjects}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <FileText className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Avg Percentage</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.averagePercentage.toFixed(1)}%</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                  <TrendingUp className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Passed</p>
                  <p className="mt-2 text-3xl font-bold text-green-600">{reportData.summary.passCount}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <Award className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Failed</p>
                  <p className="mt-2 text-3xl font-bold text-red-600">{reportData.summary.failCount}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-xl text-red-600">
                  <AlertTriangle className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Pending Publish</p>
                  <p className="mt-2 text-3xl font-bold text-amber-600">{reportData.summary.pendingPublish}</p>
                </div>
                <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
                  <FileText className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Tabs */}
      <Card>
        <CardHeader className="pb-2">
          <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
            {[
              { id: 'overview', label: 'Overview', icon: BarChart2 },
              { id: 'class-wise', label: 'Class Wise', icon: Award },
              { id: 'student-wise', label: 'Student Wise', icon: Award },
              { id: 'subject-wise', label: 'Subject Wise', icon: FileText },
              { id: 'exam-wise', label: 'Exam Wise', icon: TrendingUp },
              { id: 'grades', label: 'Grade Dist.', icon: BarChart2 },
            ].map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id as typeof activeTab)}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  activeTab === tab.id
                    ? 'bg-white text-primary-600 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {reportData && (
            <>
              {/* Overview Tab */}
              {activeTab === 'overview' && (
                <div className="p-6 space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Class-wise Summary */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Class-wise Performance</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                          {reportData.classWise.length === 0 ? (
                            <p className="text-center text-slate-500 py-8">No class data available</p>
                          ) : (
                            reportData.classWise.map((cls) => (
                              <div key={cls.classId} className="p-4 bg-slate-50 rounded-lg">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="font-medium text-slate-900">{cls.className} ({cls.classCode})</p>
                                    <p className="text-sm text-slate-500">{cls.totalStudents} students • {cls.totalSubjects} subjects</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-slate-900">{cls.averagePercentage.toFixed(1)}%</p>
                                    <Badge variant={cls.passPercentage >= 75 ? 'success' : cls.passPercentage >= 50 ? 'warning' : 'danger'}>
                                      {cls.passPercentage.toFixed(0)}% pass rate
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Subject-wise Summary */}
                    <Card>
                      <CardHeader>
                        <CardTitle>Subject-wise Performance</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-3 max-h-96 overflow-y-auto">
                          {reportData.subjectWise.length === 0 ? (
                            <p className="text-center text-slate-500 py-8">No subject data available</p>
                          ) : (
                            reportData.subjectWise.map((subj) => (
                              <div key={subj.subjectId} className="p-4 bg-slate-50 rounded-lg">
                                <div className="flex items-center justify-between">
                                  <div>
                                    <p className="font-medium text-slate-900">{subj.subjectName} ({subj.subjectCode})</p>
                                    <p className="text-sm text-slate-500">{subj.totalStudents} students enrolled</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-slate-900">{subj.averagePercentage.toFixed(1)}%</p>
                                    <Badge variant={subj.passPercentage >= 75 ? 'success' : subj.passPercentage >= 50 ? 'warning' : 'danger'}>
                                      Pass: {subj.passPercentage.toFixed(0)}%
                                    </Badge>
                                  </div>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Exam-wise & Grade Distribution */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card>
                      <CardHeader>
                        <CardTitle>Exam-wise Summary</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {reportData.examWise.length === 0 ? (
                          <p className="text-center text-slate-500 py-8">No exam data available</p>
                        ) : (
                          <div className="overflow-x-auto">
                            <Table>
                              <TableHeader>
                                <TableRow>
                                  <TableHead>Exam Type</TableHead>
                                  <TableHead className="text-right">Students</TableHead>
                                  <TableHead className="text-right">Avg %</TableHead>
                                  <TableHead className="text-right">Pass %</TableHead>
                                  <TableHead className="text-right">Highest %</TableHead>
                                </TableRow>
                              </TableHeader>
                              <TableBody>
                                {reportData.examWise.map((exam) => (
                                  <TableRow key={exam.examType} hover>
                                    <TableCell className="font-medium capitalize">{exam.examType.toLowerCase()}</TableCell>
                                    <TableCell className="text-right">{exam.totalStudents}</TableCell>
                                    <TableCell className="text-right font-bold">{exam.averagePercentage.toFixed(1)}%</TableCell>
                                    <TableCell className="text-right">
                                      <Badge variant={exam.passPercentage >= 75 ? 'success' : exam.passPercentage >= 50 ? 'warning' : 'danger'}>
                                        {exam.passPercentage.toFixed(1)}%
                                      </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-bold">{exam.highestPercentage.toFixed(1)}%</TableCell>
                                  </TableRow>
                                ))}
                              </TableBody>
                            </Table>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle>Grade Distribution</CardTitle>
                      </CardHeader>
                      <CardContent>
                        {reportData.gradeDistribution.length === 0 ? (
                          <p className="text-center text-slate-500 py-8">No grade data available</p>
                        ) : (
                          <div className="space-y-3">
                            {reportData.gradeDistribution.map((grade) => (
                              <div key={grade.grade} className="flex items-center gap-4 p-3 bg-slate-50 rounded-lg">
                                <div className="w-12 text-center">
                                  <Badge variant={getGradeColor(grade.grade)} className="w-full">
                                    {grade.grade}
                                  </Badge>
                                </div>
                                <div className="flex-1">
                                  <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                                    <div
                                      className="h-full rounded-full transition-all duration-500"
                                      style={{
                                        width: `${grade.percentage}%`,
                                        backgroundColor: getGradeColor(grade.grade) === 'success' ? '#22c55e' :
                                                        getGradeColor(grade.grade) === 'info' ? '#3b82f6' :
                                                        getGradeColor(grade.grade) === 'warning' ? '#f59e0b' :
                                                        getGradeColor(grade.grade) === 'danger' ? '#ef4444' : '#94a3b8',
                                      }}
                                    />
                                  </div>
                                </div>
                                <div className="w-24 text-right font-medium text-slate-700">
                                  {grade.count} ({grade.percentage.toFixed(1)}%)
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                </div>
              )}

              {/* Class-wise Tab */}
              {activeTab === 'class-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Class</TableHead>
                          <TableHead>Code</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Subjects</TableHead>
                          <TableHead className="text-right">Avg %</TableHead>
                          <TableHead className="text-right">Pass Rate</TableHead>
                          <TableHead>Top Performer</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.classWise.map((cls) => (
                          <TableRow key={cls.classId} hover>
                            <TableCell className="font-medium">{cls.className}</TableCell>
                            <TableCell><code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{cls.classCode}</code></TableCell>
                            <TableCell className="text-right">{cls.totalStudents}</TableCell>
                            <TableCell className="text-right">{cls.totalSubjects}</TableCell>
                            <TableCell className="text-right font-bold">{cls.averagePercentage.toFixed(1)}%</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={cls.passPercentage >= 75 ? 'success' : cls.passPercentage >= 50 ? 'warning' : 'danger'}>
                                {cls.passPercentage.toFixed(1)}%
                              </Badge>
                            </TableCell>
                            <TableCell>{cls.topPerformer || 'N/A'}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Student-wise Tab */}
              {activeTab === 'student-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                                          <Table<typeof reportData.studentWise[0]>
                        columns={[
                          { key: 'studentName', header: 'Student', className: 'font-medium' },
                          { key: 'studentIdNumber', header: 'Student ID', render: (s) => <code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{s.studentIdNumber}</code> },
                          { key: 'className', header: 'Class' },
                          { key: 'totalSubjects', header: 'Subjects', className: 'text-right' },
                          { key: 'averagePercentage', header: 'Avg %', className: 'text-right font-bold', render: (s) => `${s.averagePercentage.toFixed(1)}%` },
                          { key: 'passed', header: 'Passed', className: 'text-right text-green-600 font-medium' },
                          { key: 'failed', header: 'Failed', className: 'text-right text-red-600 font-medium' },
                          { key: 'status', header: 'Status', render: (s) => <Badge variant={getStatusColor(s.status)}>{s.status}</Badge> }
                        ]}
                        data={reportData.studentWise}
                        keyExtractor={(s) => s.studentId}
                        hoverable
                      />
                  </div>
                </div>
              )}

              {/* Subject-wise Tab */}
              {activeTab === 'subject-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <Table<typeof reportData.subjectWise[0]>
                      columns={[
                        { key: 'subjectName', header: 'Subject', className: 'font-medium' },
                        { key: 'subjectCode', header: 'Code', render: (subj) => <code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{subj.subjectCode}</code> },
                        { key: 'totalStudents', header: 'Students', className: 'text-right' },
                        { key: 'averagePercentage', header: 'Avg %', className: 'text-right font-bold', render: (subj) => `${subj.averagePercentage.toFixed(1)}%` },
                        { key: 'passPercentage', header: 'Pass Rate', className: 'text-right', render: (subj) => <Badge variant={subj.passPercentage >= 75 ? 'success' : subj.passPercentage >= 50 ? 'warning' : 'danger'}> {subj.passPercentage.toFixed(1)}% </Badge> },
                        { key: 'highestMarks', header: 'Highest', className: 'text-right text-green-600 font-medium', render: (subj) => `${subj.highestMarks}%` },
                        { key: 'lowestMarks', header: 'Lowest', className: 'text-right text-red-600 font-medium', render: (subj) => `${subj.lowestMarks}%` }
                      ]}
                      data={reportData.subjectWise}
                      keyExtractor={(subj) => subj.subjectId}
                      hoverable
                    />
                  </div>
                </div>
              )}

              {/* Exam-wise Tab */}
              {activeTab === 'exam-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Exam Type</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Avg %</TableHead>
                          <TableHead className="text-right">Pass %</TableHead>
                          <TableHead className="text-right">Highest %</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.examWise.map((exam) => (
                          <TableRow key={exam.examType} hover>
                            <TableCell className="font-medium capitalize">{exam.examType.toLowerCase()}</TableCell>
                            <TableCell className="text-right">{exam.totalStudents}</TableCell>
                            <TableCell className="text-right font-bold">{exam.averagePercentage.toFixed(1)}%</TableCell>
                            <TableCell className="text-right">
                              <Badge variant={exam.passPercentage >= 75 ? 'success' : exam.passPercentage >= 50 ? 'warning' : 'danger'}>
                                {exam.passPercentage.toFixed(1)}%
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right font-bold">{exam.highestPercentage.toFixed(1)}%</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Grades Tab */}
              {activeTab === 'grades' && (
                <div className="p-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Grade Distribution Analysis</CardTitle>
                      <CardDescription>Detailed breakdown of grade distribution across all subjects</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {reportData.gradeDistribution.length === 0 ? (
                        <p className="text-center text-slate-500 py-8">No grade data available</p>
                      ) : (
                        <div className="space-y-3">
                          {reportData.gradeDistribution.map((grade) => (
                            <div key={grade.grade} className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                              <div className="w-16 text-center">
                                <Badge variant={getGradeColor(grade.grade)} className="w-full text-base px-4 py-2">
                                  {grade.grade}
                                </Badge>
                              </div>
                              <div className="flex-1">
                                <div className="h-3 bg-slate-200 rounded-full overflow-hidden">
                                  <div
                                    className="h-full rounded-full transition-all duration-500"
                                    style={{
                                      width: `${grade.percentage}%`,
                                      backgroundColor: getGradeColor(grade.grade) === 'success' ? '#22c55e' :
                                                      getGradeColor(grade.grade) === 'info' ? '#3b82f6' :
                                                      getGradeColor(grade.grade) === 'warning' ? '#f59e0b' :
                                                      getGradeColor(grade.grade) === 'danger' ? '#ef4444' : '#94a3b8',
                                    }}
                                  />
                                </div>
                              </div>
                              <div className="w-32 text-right font-bold text-slate-700">
                                {grade.count} students
                              </div>
                              <div className="w-24 text-right font-medium text-slate-700">
                                {grade.percentage.toFixed(1)}%
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};