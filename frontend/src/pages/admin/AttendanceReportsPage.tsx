import React, { useState, useEffect, useCallback } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Input } from '../../components/ui/Input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Download, Filter, BarChart2, Calendar, Users, AlertTriangle } from 'lucide-react';
import { formatDate, formatRelativeTime, generateCSV, downloadCSV } from '../../utils';
import type { Attendance, Student, Class, Subject, QueryParams, AttendanceReport } from '../../types';

// Type for the transformed report data
interface TransformedReportData {
  summary: {
    totalStudents: number;
    totalClasses: number;
    averageAttendance: number;
    lowAttendanceCount: number;
  };
  classWise: Array<{
    classId: string;
    className: string;
    classCode: string;
    totalStudents: number;
    totalSessions: number;
    averageAttendance: number;
    lowAttendanceStudents: number;
  }>;
  studentWise: Array<{
    studentId: string;
    studentName: string;
    studentIdNumber: string;
    className: string;
    totalClasses: number;
    attendedClasses: number;
    percentage: number;
    status: 'GOOD' | 'WARNING' | 'CRITICAL';
  }>;
  subjectWise: Array<{
    subjectId: string;
    subjectName: string;
    subjectCode: string;
    totalSessions: number;
    averageAttendance: number;
  }>;
  monthlyTrend: Array<{
    month: string;
    present: number;
    absent: number;
    percentage: number;
  }>;
}

// Transform API response to the expected state structure
const transformReportData = (attendanceReports: AttendanceReport[], classes: Class[], subjects: Subject[], students: Student[]): TransformedReportData => {
  // Group by class
  const classMap = new Map<string, { class: Class; reports: AttendanceReport[] }>();
  attendanceReports.forEach(report => {
    const student = report.student;
    if (!student) return;
    const classId = student.classId;
    const cls = classes.find(c => c.id === classId);
    if (!cls) return;
    if (!classMap.has(classId)) {
      classMap.set(classId, { class: cls, reports: [] });
    }
    classMap.get(classId)!.reports.push(report);
  });

  // Group by subject
  const subjectMap = new Map<string, { subject: Subject; reports: AttendanceReport[] }>();
  attendanceReports.forEach(report => {
    const subjectId = report.subjectId;
    const subject = subjects.find(s => s.id === subjectId);
    if (!subject) return;
    if (!subjectMap.has(subjectId)) {
      subjectMap.set(subjectId, { subject, reports: [] });
    }
    subjectMap.get(subjectId)!.reports.push(report);
  });

  // Group by student
  const studentMap = new Map<string, { student: Student; reports: AttendanceReport[] }>();
  attendanceReports.forEach(report => {
    const studentId = report.studentId;
    const student = students.find(s => s.id === studentId);
    if (!student) return;
    if (!studentMap.has(studentId)) {
      studentMap.set(studentId, { student, reports: [] });
    }
    studentMap.get(studentId)!.reports.push(report);
  });

  // Build classWise
  const classWise = Array.from(classMap.values()).map(({ class: cls, reports }) => {
    const totalStudents = new Set(reports.map(r => r.studentId)).size;
    const totalSessions = new Set(reports.flatMap(r => r.records.map(rec => rec.date))).size;
    const totalClasses = reports.reduce((sum, r) => sum + r.totalClasses, 0);
    const attendedClasses = reports.reduce((sum, r) => sum + r.attendedClasses, 0);
    const averageAttendance = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;
    const lowAttendanceStudents = reports.filter(r => r.percentage < 75).length;
    return {
      classId: cls.id,
      className: cls.name,
      classCode: cls.code,
      totalStudents,
      totalSessions,
      averageAttendance,
      lowAttendanceStudents,
    };
  });

  // Build subjectWise
  const subjectWise = Array.from(subjectMap.values()).map(({ subject, reports }) => {
    const totalSessions = new Set(reports.flatMap(r => r.records.map(rec => rec.date))).size;
    const totalClasses = reports.reduce((sum, r) => sum + r.totalClasses, 0);
    const attendedClasses = reports.reduce((sum, r) => sum + r.attendedClasses, 0);
    const averageAttendance = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;
    return {
      subjectId: subject.id,
      subjectName: subject.name,
      subjectCode: subject.code,
      totalSessions,
      averageAttendance,
    };
  });

  // Build studentWise
  const studentWise = Array.from(studentMap.values()).map(({ student, reports }) => {
    const totalClasses = reports.reduce((sum, r) => sum + r.totalClasses, 0);
    const attendedClasses = reports.reduce((sum, r) => sum + r.attendedClasses, 0);
    const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;
    const status = percentage >= 75 ? 'GOOD' : percentage >= 60 ? 'WARNING' : 'CRITICAL';
    const cls = classes.find(c => c.id === student.classId);
    return {
      studentId: student.id,
      studentName: `${student.firstName} ${student.lastName}`,
      studentIdNumber: student.rollNumber || student.studentId,
      className: cls?.name || 'Unknown',
      totalClasses,
      attendedClasses,
      percentage,
      status,
    };
  });

  // Build monthlyTrend
  const monthMap = new Map<string, { present: number; absent: number }>();
  attendanceReports.forEach(report => {
    report.records.forEach(record => {
      const month = record.date.substring(0, 7); // YYYY-MM
      if (!monthMap.has(month)) {
        monthMap.set(month, { present: 0, absent: 0 });
      }
      const m = monthMap.get(month)!;
      if (record.status === 'PRESENT' || record.status === 'LATE') {
        m.present++;
      } else if (record.status === 'ABSENT') {
        m.absent++;
      }
    });
  });

  const monthlyTrend = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, { present, absent }]) => ({
      month,
      present,
      absent,
      percentage: (present + absent) > 0 ? Math.round((present / (present + absent)) * 100) : 0,
    }));

  // Summary
  const totalStudents = new Set(attendanceReports.map(r => r.studentId)).size;
  const totalClasses = classMap.size;
  const allTotalClasses = attendanceReports.reduce((sum, r) => sum + r.totalClasses, 0);
  const allAttendedClasses = attendanceReports.reduce((sum, r) => sum + r.attendedClasses, 0);
  const averageAttendance = allTotalClasses > 0 ? Math.round((allAttendedClasses / allTotalClasses) * 100) : 0;
  const lowAttendanceCount = attendanceReports.filter(r => r.percentage < 75).length;

  return {
    summary: { totalStudents, totalClasses, averageAttendance, lowAttendanceCount },
    classWise,
    studentWise,
    subjectWise,
    monthlyTrend,
  };
};

export const AttendanceReportsPage = () => {
  const { success, error } = useToast();
  const [reportData, setReportData] = useState<TransformedReportData | null>(null);
  const [rawAttendanceReports, setRawAttendanceReports] = useState<AttendanceReport[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [filters, setFilters] = useState({
    classId: '',
    subjectId: '',
    academicYear: '',
    semester: '',
    startDate: '',
    endDate: '',
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'class-wise' | 'student-wise' | 'subject-wise' | 'trends'>('overview');
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [students, setStudents] = useState<Student[]>([]);

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const attendanceReportParams = {
        classId: filters.classId || undefined,
        subjectId: filters.subjectId || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      };

      const [reportRes, classesRes, subjectsRes, studentsRes] = await Promise.all([
        campusApi.getAttendanceReport(attendanceReportParams),
        campusApi.getClasses({ limit: 100, filters: { isActive: true } }),
        campusApi.getSubjects({ limit: 200, filters: { isActive: true } }),
        campusApi.getStudents({ limit: 1000, filters: { isActive: true } }),
      ]);

      if (reportRes.success && reportRes.data) {
        setRawAttendanceReports(reportRes.data);
        // Transform data after fetching classes, subjects, students
        if (classesRes.success && subjectsRes.success && studentsRes.success) {
          const transformed = transformReportData(
            reportRes.data,
            classesRes.data?.data || [],
            subjectsRes.data?.data || [],
            studentsRes.data?.data || []
          );
          setReportData(transformed);
        }
      }
      if (classesRes.success && classesRes.data) {
        setClasses(classesRes.data.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data.data);
      }
      if (studentsRes.success && studentsRes.data) {
        setStudents(studentsRes.data.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch attendance report');
    } finally {
      setIsLoading(false);
    }
  }, [filters, error]);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  const handleFilterChange = (key: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async (type: 'csv' | 'pdf') => {
    try {
      const attendanceReportParams = {
        classId: filters.classId || undefined,
        subjectId: filters.subjectId || undefined,
        startDate: filters.startDate || undefined,
        endDate: filters.endDate || undefined,
      };

      const response = await campusApi.getAttendanceReport(attendanceReportParams);

      if (response.success && response.data) {
        let csvData = '';
        let filename = '';

        // We need to transform the data for export too
        const [classesRes, subjectsRes, studentsRes] = await Promise.all([
          campusApi.getClasses({ limit: 100, filters: { isActive: true } }),
          campusApi.getSubjects({ limit: 200, filters: { isActive: true } }),
          campusApi.getStudents({ limit: 1000, filters: { isActive: true } }),
        ]);

        const transformed = transformReportData(
          response.data,
          classesRes.data?.data || [],
          subjectsRes.data?.data || [],
          studentsRes.data?.data || []
        );

        if (activeTab === 'student-wise' && transformed) {
          csvData = generateCSV(transformed.studentWise.map(s => ({
            'Student Name': s.studentName,
            'Student ID': s.studentIdNumber,
            'Class': s.className,
            'Total Classes': s.totalClasses,
            'Attended': s.attendedClasses,
            'Percentage': `${s.percentage.toFixed(1)}%`,
            'Status': s.percentage >= 75 ? 'Good (≥75%)' : s.percentage >= 60 ? 'Warning (60-74%)' : 'Critical (<60%)'
          })));
          filename = `attendance-report-student-wise-${new Date().toISOString().split('T')[0]}.csv`;
        } else if (activeTab === 'class-wise' && transformed) {
          csvData = generateCSV(transformed.classWise.map(c => ({
            'Class Name': c.className,
            'Class Code': c.classCode,
            'Total Students': c.totalStudents,
            'Total Sessions': c.totalSessions,
            'Average Attendance': `${c.averageAttendance.toFixed(1)}%`,
            'Low Attendance Students': c.lowAttendanceStudents
          })));
          filename = `attendance-report-class-wise-${new Date().toISOString().split('T')[0]}.csv`;
        } else if (activeTab === 'subject-wise' && transformed) {
          csvData = generateCSV(transformed.subjectWise.map(s => ({
            'Subject Name': s.subjectName,
            'Subject Code': s.subjectCode,
            'Total Sessions': s.totalSessions,
            'Average Attendance': `${s.averageAttendance.toFixed(1)}%`,
            'Status': s.averageAttendance >= 75 ? 'Good' : s.averageAttendance >= 60 ? 'Warning' : 'Critical'
          })));
          filename = `attendance-report-subject-wise-${new Date().toISOString().split('T')[0]}.csv`;
        } else if (transformed) {
          csvData = generateCSV(transformed.monthlyTrend.map(m => ({
            'Month': m.month,
            'Present': m.present,
            'Absent': m.absent,
            'Total': m.present + m.absent,
            'Percentage': `${m.percentage.toFixed(1)}%`
          })));
          filename = `attendance-report-trends-${new Date().toISOString().split('T')[0]}.csv`;
        }

        if (csvData) {
          downloadCSV(csvData, filename);
          success('Exported', `Attendance report exported as CSV`);
        }
      } else {
        error('Error', response.message || 'Failed to export report');
      }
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'GOOD': return 'success';
      case 'WARNING': return 'warning';
      case 'CRITICAL': return 'danger';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (percentage: number) => {
    if (percentage >= 75) return 'GOOD';
    if (percentage >= 60) return 'WARNING';
    return 'CRITICAL';
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Attendance Reports</h1>
            <p className="text-slate-500 mt-1">View and analyze attendance data</p>
          </div>
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 h-96"><div /></CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Attendance Reports</h1>
          <p className="text-slate-500 mt-1">View and analyze attendance data across classes, students, and subjects</p>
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
            <div className="grid grid-cols-2 gap-2 sm:hidden">
              <Input
                label="Start Date"
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
              />
              <Input
                label="End Date"
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
              />
            </div>
            <div className="hidden sm:flex gap-2">
              <Input
                label="Start Date"
                name="startDate"
                type="date"
                value={filters.startDate}
                onChange={(e) => handleFilterChange('startDate', e.target.value)}
                className="w-40"
              />
              <Input
                label="End Date"
                name="endDate"
                type="date"
                value={filters.endDate}
                onChange={(e) => handleFilterChange('endDate', e.target.value)}
                className="w-40"
              />
            </div>
            <Button variant="primary" onClick={fetchReport}>
              <Filter className="w-4 h-4 mr-2" />
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      {reportData && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Students</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.totalStudents}</p>
                </div>
                <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                  <Users className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Total Classes</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.totalClasses}</p>
                </div>
                <div className="p-3 bg-green-100 rounded-xl text-green-600">
                  <Calendar className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Average Attendance</p>
                  <p className="mt-2 text-3xl font-bold text-slate-900">{reportData.summary.averageAttendance.toFixed(1)}%</p>
                </div>
                <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                  <BarChart2 className="w-6 h-6" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-slate-500">Low Attendance (&lt;75%)</p>
                  <p className="mt-2 text-3xl font-bold text-red-600">{reportData.summary.lowAttendanceCount}</p>
                </div>
                <div className="p-3 bg-red-100 rounded-xl text-red-600">
                  <AlertTriangle className="w-6 h-6" />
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
              { id: 'class-wise', label: 'Class Wise', icon: Users },
              { id: 'student-wise', label: 'Student Wise', icon: Users },
              { id: 'subject-wise', label: 'Subject Wise', icon: Calendar },
              { id: 'trends', label: 'Trends', icon: BarChart2 },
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
                        <CardTitle>Class-wise Attendance</CardTitle>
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
                                    <p className="text-sm text-slate-500">{cls.totalStudents} students • {cls.totalSessions} sessions</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-slate-900">{cls.averageAttendance.toFixed(1)}%</p>
                                    <Badge variant={cls.averageAttendance >= 75 ? 'success' : cls.averageAttendance >= 60 ? 'warning' : 'danger'}>
                                      {cls.lowAttendanceStudents} low attendance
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
                        <CardTitle>Subject-wise Attendance</CardTitle>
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
                                    <p className="text-sm text-slate-500">{subj.totalSessions} sessions conducted</p>
                                  </div>
                                  <div className="text-right">
                                    <p className="text-2xl font-bold text-slate-900">{subj.averageAttendance.toFixed(1)}%</p>
                                    <Badge variant={subj.averageAttendance >= 75 ? 'success' : subj.averageAttendance >= 60 ? 'warning' : 'danger'}>
                                      {subj.averageAttendance >= 75 ? 'Good' : subj.averageAttendance >= 60 ? 'Warning' : 'Critical'}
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

                  {/* Monthly Trend */}
                  <Card>
                    <CardHeader>
                      <CardTitle>Monthly Attendance Trend</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {reportData.monthlyTrend.length === 0 ? (
                        <p className="text-center text-slate-500 py-8">No trend data available</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table<typeof reportData.monthlyTrend[0]>
                            columns={[
                              { key: 'month', header: 'Month', className: 'font-medium' },
                              { key: 'present', header: 'Present', className: 'text-right text-green-600 font-medium' },
                              { key: 'absent', header: 'Absent', className: 'text-right text-red-600 font-medium' },
                              { key: 'total', header: 'Total', className: 'text-right', render: (row) => row.present + row.absent },
                              { key: 'percentage', header: 'Percentage', className: 'text-right font-bold', render: (row) => `${row.percentage.toFixed(1)}%` }
                            ]}
                            data={reportData.monthlyTrend}
                            keyExtractor={(m) => m.month}
                            hoverable
                          />
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Class-wise Tab */}
              {activeTab === 'class-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <Table<typeof reportData.classWise[0]>
                      columns={[
                        { key: 'className', header: 'Class', className: 'font-medium' },
                        { key: 'classCode', header: 'Code', render: (cls) => <code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{cls.classCode}</code> },
                        { key: 'totalStudents', header: 'Students', className: 'text-right' },
                        { key: 'totalSessions', header: 'Sessions', className: 'text-right' },
                        { key: 'averageAttendance', header: 'Avg Attendance', className: 'text-right font-bold', render: (cls) => `${cls.averageAttendance.toFixed(1)}%` },
                        { key: 'lowAttendanceStudents', header: 'Low Attendance', className: 'text-right', render: (cls) => <Badge variant={cls.lowAttendanceStudents > 0 ? 'danger' : 'success'}>{cls.lowAttendanceStudents}</Badge> }
                      ]}
                      data={reportData.classWise}
                      keyExtractor={(cls) => cls.classId}
                      hoverable
                    />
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
                        { key: 'totalClasses', header: 'Total Classes', className: 'text-right' },
                        { key: 'attendedClasses', header: 'Attended', className: 'text-right text-green-600 font-medium' },
                        { key: 'percentage', header: 'Percentage', className: 'text-right font-bold', render: (s) => `${s.percentage.toFixed(1)}%` },
                        { key: 'status', header: 'Status', render: (s) => <Badge variant={getStatusColor(s.status)}>{s.percentage >= 75 ? 'Good (≥75%)' : s.percentage >= 60 ? 'Warning (60-74%)' : 'Critical (<60%)'}</Badge> }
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
                        { key: 'totalSessions', header: 'Sessions', className: 'text-right' },
                        { key: 'averageAttendance', header: 'Avg Attendance', className: 'text-right font-bold', render: (subj) => `${subj.averageAttendance.toFixed(1)}%` },
                        { key: 'status', header: 'Status', render: (subj) => <Badge variant={subj.averageAttendance >= 75 ? 'success' : subj.averageAttendance >= 60 ? 'warning' : 'danger'}> {subj.averageAttendance >= 75 ? 'Good' : subj.averageAttendance >= 60 ? 'Warning' : 'Critical'} </Badge> }
                      ]}
                      data={reportData.subjectWise}
                      keyExtractor={(subj) => subj.subjectId}
                      hoverable
                    />
                  </div>
                </div>
              )}

              {/* Trends Tab */}
              {activeTab === 'trends' && (
                <div className="p-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Monthly Attendance Trend</CardTitle>
                      <CardDescription>Track attendance patterns over time</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {reportData.monthlyTrend.length === 0 ? (
                        <p className="text-center text-slate-500 py-8">No trend data available</p>
                      ) : (
                        <div className="overflow-x-auto">
                          <Table<typeof reportData.monthlyTrend[0]>
                            columns={[
                              { key: 'month', header: 'Month', className: 'font-medium' },
                              { key: 'present', header: 'Present', className: 'text-right text-green-600 font-medium' },
                              { key: 'absent', header: 'Absent', className: 'text-right text-red-600 font-medium' },
                              { key: 'late', header: 'Late', className: 'text-right text-amber-600 font-medium', render: () => 0 },
                              { key: 'total', header: 'Total', className: 'text-right', render: (row) => row.present + row.absent },
                              { key: 'percentage', header: 'Percentage', className: 'text-right font-bold', render: (row) => <span className={row.percentage >= 75 ? 'text-green-600' : row.percentage >= 60 ? 'text-amber-600' : 'text-red-600'}> {row.percentage.toFixed(1)}% </span> }
                            ]}
                            data={reportData.monthlyTrend}
                            keyExtractor={(m) => m.month}
                            hoverable
                          />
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

