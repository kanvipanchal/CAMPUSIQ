import React, { useState, useEffect, useCallback } from 'react';
import { mockApi } from '../../services/mockApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Download, Filter, BarChart2, Calendar, Users, AlertTriangle } from 'lucide-react';
import { formatDate, formatRelativeTime } from '../../utils';
import type { Attendance, Student, Class, Subject, QueryParams } from '../../types';

export const AttendanceReportsPage = () => {
  const { success, error } = useToast();
  const [reportData, setReportData] = useState<{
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
  } | null>(null);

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

  const fetchReport = useCallback(async () => {
    setIsLoading(true);
    try {
      const params: QueryParams = {
        page: 1,
        limit: 1000,
        filters: {
          classId: filters.classId || undefined,
          subjectId: filters.subjectId || undefined,
          academicYear: filters.academicYear || undefined,
          semester: filters.semester ? parseInt(filters.semester) : undefined,
          startDate: filters.startDate || undefined,
          endDate: filters.endDate || undefined,
        },
      };

      const [reportRes, classesRes, subjectsRes] = await Promise.all([
        mockApi.getAttendanceReport(params),
        mockApi.getClasses({ limit: 100, filters: { isActive: true } }),
        mockApi.getSubjects({ limit: 200, filters: { isActive: true } }),
      ]);

      if (reportRes.success && reportRes.data) {
        setReportData(reportRes.data);
      }
      if (classesRes.success && classesRes.data) {
        setClasses(classesRes.data.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data.data);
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

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  const handleExport = async (type: 'csv' | 'pdf') => {
    try {
      const response = await mockApi.exportAttendanceReport({
        ...filters,
        format: type,
      });

      if (response.success && response.data) {
        // Create download link
        const blob = new Blob([response.data], { type: type === 'csv' ? 'text/csv' : 'application/pdf' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendance-report-${new Date().toISOString().split('T')[0]}.${type}`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        success('Exported', `Attendance report exported as ${type.toUpperCase()}`);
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
                  <p className="text-sm font-medium text-slate-500">Low Attendance (<75%)</p>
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
                      </CardContent                    </Card>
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
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Month</TableHead>
                                <TableHead className="text-right">Present</TableHead>
                                <TableHead className="text-right">Absent</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="text-right">Percentage</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportData.monthlyTrend.map((month) => (
                                <TableRow key={month.month}>
                                  <TableCell className="font-medium">{month.month}</TableCell>
                                  <TableCell className="text-right text-green-600 font-medium">{month.present}</TableCell>
                                  <TableCell className="text-right text-red-600 font-medium">{month.absent}</TableCell>
                                  <TableCell className="text-right">{month.present + month.absent}</TableCell>
                                  <TableCell className="text-right font-bold">
                                    {month.percentage.toFixed(1)}%
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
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
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Class</TableHead>
                          <TableHead>Code</TableHead>
                          <TableHead className="text-right">Students</TableHead>
                          <TableHead className="text-right">Sessions</TableHead>
                          <TableHead className="text-right">Avg Attendance</TableHead>
                          <TableHead className="text-right">Low Attendance</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.classWise.map((cls) => (
                          <TableRow key={cls.classId} hover>
                            <TableCell className="font-medium">{cls.className}</TableCell>
                            <TableCell><code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{cls.classCode}</code></TableCell>
                            <TableCell className="text-right">{cls.totalStudents}</TableCell>
                            <TableCell className="text-right">{cls.totalSessions}</TableCell>
                            <TableCell className="text-right font-bold">
                              {cls.averageAttendance.toFixed(1)}%
                            </TableCell>
                            <TableCell className="text-right">
                              <Badge variant={cls.lowAttendanceStudents > 0 ? 'danger' : 'success'}>
                                {cls.lowAttendanceStudents}
                              </Badge>
                            </TableCell>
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
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Student</TableHead>
                          <TableHead>Student ID</TableHead>
                          <TableHead>Class</TableHead>
                          <TableHead className="text-right">Total Classes</TableHead>
                          <TableHead className="text-right">Attended</TableHead>
                          <TableHead className="text-right">Percentage</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.studentWise.map((student) => (
                          <TableRow key={student.studentId} hover>
                            <TableCell className="font-medium">{student.studentName}</TableCell>
                            <TableCell><code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{student.studentIdNumber}</code></TableCell>
                            <TableCell>{student.className}</TableCell>
                            <TableCell className="text-right">{student.totalClasses}</TableCell>
                            <TableCell className="text-right text-green-600 font-medium">{student.attendedClasses}</TableCell>
                            <TableCell className="text-right font-bold">
                              {student.percentage.toFixed(1)}%
                            </TableCell>
                            <TableCell>
                              <Badge variant={getStatusColor(student.status)}>
                                {student.percentage >= 75 ? 'Good (≥75%)' : student.percentage >= 60 ? 'Warning (60-74%)' : 'Critical (<60%)'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              )}

              {/* Subject-wise Tab */}
              {activeTab === 'subject-wise' && (
                <div className="p-6">
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Subject</TableHead>
                          <TableHead>Code</TableHead>
                          <TableHead className="text-right">Sessions</TableHead>
                          <TableHead className="text-right">Avg Attendance</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reportData.subjectWise.map((subj) => (
                          <TableRow key={subj.subjectId} hover>
                            <TableCell className="font-medium">{subj.subjectName}</TableCell>
                            <TableCell><code className="bg-slate-100 px-2 py-0.5 rounded text-sm">{subj.subjectCode}</code></TableCell>
                            <TableCell className="text-right">{subj.totalSessions}</TableCell>
                            <TableCell className="text-right font-bold">{subj.averageAttendance.toFixed(1)}%</TableCell>
                            <TableCell>
                              <Badge variant={subj.averageAttendance >= 75 ? 'success' : subj.averageAttendance >= 60 ? 'warning' : 'danger'}>
                                {subj.averageAttendance >= 75 ? 'Good' : subj.averageAttendance >= 60 ? 'Warning' : 'Critical'}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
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
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>Month</TableHead>
                                <TableHead className="text-right">Present</TableHead>
                                <TableHead className="text-right">Absent</TableHead>
                                <TableHead className="text-right">Late</TableHead>
                                <TableHead className="text-right">Total</TableHead>
                                <TableHead className="text-right">Percentage</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportData.monthlyTrend.map((month) => (
                                <TableRow key={month.month}>
                                  <TableCell className="font-medium">{month.month}</TableCell>
                                  <TableCell className="text-right text-green-600 font-medium">{month.present}</TableCell>
                                  <TableCell className="text-right text-red-600 font-medium">{month.absent}</TableCell>
                                  <TableCell className="text-right text-amber-600 font-medium">0</TableCell>
                                  <TableCell className="text-right">{month.present + month.absent}</TableCell>
                                  <TableCell className="text-right font-bold">
                                    <span className={month.percentage >= 75 ? 'text-green-600' : month.percentage >= 60 ? 'text-amber-600' : 'text-red-600'}>
                                      {month.percentage.toFixed(1)}%
                                    </span>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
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

// Need to add Input import
import { Input } from '../../components/ui/Input';