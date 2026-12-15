import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Users, BookOpen, Award, AlertTriangle, TrendingUp, BarChart3, Clock, CheckCircle, XCircle, Sparkles } from 'lucide-react';
import { formatDate, formatRelativeTime, calculatePercentage, calculateGrade } from '../../utils';
import type { Student, Attendance, Marks, MarksReport, Class, Subject, Activity, Exam } from '../../types';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [stats, setStats] = useState<{
    overallAttendance: number;
    totalClasses: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    averagePercentage: number;
    currentSemester: number;
    upcomingExams: number;
  } | null>(null);
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([]);
  const [recentMarks, setRecentMarks] = useState<MarksReport[]>([]);
  const [upcomingExams, setUpcomingExams] = useState<Exam[]>([]);
  const [currentClass, setCurrentClass] = useState<Class | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [studentRes, statsRes, attendanceRes, marksRes, examsRes, classRes, subjectsRes] = await Promise.all([
        campusApi.getMyProfile('current-student-id'),
        campusApi.getStudentDashboardStats(),
        campusApi.getMyAttendance('current-student-id', { limit: 5 }),
        campusApi.getMyStudentMarks('current-student-id', { limit: 5 }),
        campusApi.getMyExams('current-student-id', { limit: 5 }),
        campusApi.getMyClass('current-student-id'),
        campusApi.getMySubjects('current-student-id'),
      ]);

      if (studentRes.success && studentRes.data) {
        setStudent(studentRes.data);
      }
      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (attendanceRes.success && attendanceRes.data) {
        setRecentAttendance(attendanceRes.data.data);
      }
      if (marksRes.success && marksRes.data) {
        setRecentMarks(marksRes.data);
      }
      if (examsRes.success && examsRes.data) {
        // Filter upcoming exams
        const now = new Date();
        const upcoming = examsRes.data.filter(e => new Date(e.date) >= now).slice(0, 5);
        setUpcomingExams(upcoming);
      }
      if (classRes.success && classRes.data) {
        setCurrentClass(classRes.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getAttendanceColor = (percentage: number) => {
    if (percentage >= 75) return 'text-green-600';
    if (percentage >= 60) return 'text-amber-600';
    return 'text-red-600';
  };

  const getAttendanceBg = (percentage: number) => {
    if (percentage >= 75) return 'bg-green-100';
    if (percentage >= 60) return 'bg-amber-100';
    return 'bg-red-100';
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 mt-1">Welcome back! Here's your academic overview.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6 h-24" />
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="animate-pulse"><CardContent className="p-6 h-64" /></Card>
          <Card className="animate-pulse"><CardContent className="p-6 h-64" /></Card>
        </div>
      </div>
    );
  }

  if (!student) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          </div>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <AlertTriangle className="w-16 h-16 mx-auto text-amber-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">Unable to load profile</h3>
            <p className="text-slate-500">Please log in again or contact support.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome back, {student.firstName}! Here's your academic overview.</p>
        </div>
      </div>

      {/* Student Info Card */}
      <Card className="bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
        <CardContent className="p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full bg-primary-600 flex items-center justify-center text-white font-bold text-2xl">
                {student.firstName.charAt(0)}{student.lastName.charAt(0)}
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{student.firstName} {student.lastName}</h2>
                <p className="text-slate-600">{student.studentId} • {student.email}</p>
                <div className="flex items-center gap-4 mt-2 text-sm text-slate-600">
                  <span className="flex items-center gap-1">
                    <Badge variant="info">{student.department}</Badge>
                  </span>
                  <span className="flex items-center gap-1">
                    <Users className="w-3 h-3" />
                    {currentClass?.name} ({currentClass?.code}) • Sem {student.semester}
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3" />
                    Batch {student.batch}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/student/profile')} leftIcon={<Calendar className="w-4 h-4" />}>
                View Profile
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Overall Attendance</p>
                <p className="mt-2 text-3xl font-bold {getAttendanceColor(stats?.overallAttendance || 0)}">
                  {stats?.overallAttendance || 0}%
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {stats?.presentCount || 0} Present / {stats?.absentCount || 0} Absent / {stats?.lateCount || 0} Late
                </p>
              </div>
              <div className={`p-3 rounded-xl ${getAttendanceBg(stats?.overallAttendance || 0)}`}>
                <Calendar className={`w-6 h-6 ${getAttendanceColor(stats?.overallAttendance || 0)}`} />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Average Percentage</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats?.averagePercentage || 0}%</p>
                <p className="text-xs text-slate-500 mt-1">Across all subjects</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-xl text-purple-600">
                <Award className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Classes</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats?.totalClasses || 0}</p>
                <p className="text-xs text-slate-500 mt-1">This semester</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl text-blue-600">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Upcoming Exams</p>
                <p className="mt-2 text-3xl font-bold text-amber-600">{stats?.upcomingExams || upcomingExams.length}</p>
                <p className="text-xs text-slate-500 mt-1">Next 30 days</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
                <Clock className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-primary-200 bg-gradient-to-r from-primary-50 to-white">
        <CardContent className="flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Sparkles className="mt-1 h-6 w-6 text-primary-600" />
            <div>
              <h2 className="font-semibold text-slate-900">AI-Powered Academic Assistant</h2>
              <p className="mt-1 text-sm text-slate-600">
                Ask for feedback based on your attendance and published marks.
              </p>
            </div>
          </div>
          <Button variant="primary" onClick={() => navigate('/student/academic-assistant')}>
            Open assistant
          </Button>
        </CardContent>
      </Card>

      {/* Current Class & Subjects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Current Class */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Current Class
              </CardTitle>
              <CardDescription>Your assigned class for this semester</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {currentClass ? (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-lg bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-xl">
                      {currentClass.code.split(' ')[0].charAt(0)}
                    </div>
                    <div className="flex-1">
                      <h3 className="font-semibold text-slate-900">{currentClass.name}</h3>
                      <p className="text-sm text-slate-500">{currentClass.code} • {currentClass.department} • Sem {currentClass.semester}</p>
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{currentClass.students?.length || 0}</p>
                    <p className="text-xs text-slate-500">Classmates</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{subjects.length}</p>
                    <p className="text-xs text-slate-500">Subjects</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{currentClass.faculty ? 1 : 0}</p>
                    <p className="text-xs text-slate-500">Class Teacher</p>
                  </div>
                </div>
                {currentClass.faculty && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-100">
                    <Users className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-800">
                      Class Teacher: {currentClass.faculty.firstName} {currentClass.faculty.lastName}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <Users className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No class assigned</h3>
                <p className="text-slate-500">You are not assigned to any class for the current semester.</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Subjects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                My Subjects
              </CardTitle>
              <CardDescription>Subjects for current semester</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/student/subjects')}>
              View All
            </Button>
          </CardHeader>
          <CardContent>
            {subjects.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No subjects assigned</h3>
                <p className="text-slate-500">Subjects will appear here once assigned.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {subjects.slice(0, 5).map((subject) => (
                  <div key={subject.id} className="p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center text-green-600">
                          <BookOpen className="w-4 h-4" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{subject.name}</p>
                          <p className="text-xs text-slate-500">{subject.code} • {subject.credits} credits</p>
                        </div>
                      </div>
                      <Badge variant="info" className="text-xs">Sem {subject.semester}</Badge>
                    </div>
                  </div>
                ))}
                {subjects.length > 5 && (
                  <Button variant="ghost" fullWidth size="sm" onClick={() => navigate('/student/subjects')}>
                    View all {subjects.length} subjects
                  </Button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Exams & Recent Attendance */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Exams */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Upcoming Exams
              </CardTitle>
              <CardDescription>Exams in the next 30 days</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/student/marks')}>
              View All
            </Button>
          </CardHeader>
          <CardContent>
            {upcomingExams.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <Clock className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No upcoming exams</h3>
                <p className="text-slate-500">No exams scheduled in the next 30 days.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingExams.map((exam) => (
                  <div key={exam.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
                          <Award className="w-5 h-5" />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{exam.name}</p>
                          <p className="text-xs text-slate-500">{exam.subject?.name} • {exam.type} • {exam.maxMarks} marks</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-slate-900">{formatDate(exam.date)}</p>
                        <p className="text-xs text-slate-500">{formatRelativeTime(exam.date)}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Attendance */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Recent Attendance
              </CardTitle>
              <CardDescription>Last 5 attendance records</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/student/attendance')}>
              View All
            </Button>
          </CardHeader>
          <CardContent>
            {recentAttendance.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <Calendar className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No attendance records</h3>
                <p className="text-slate-500">Your attendance records will appear here.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAttendance.map((record) => (
                  <div key={record.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                          record.status === 'PRESENT' ? 'bg-green-100 text-green-600' :
                          record.status === 'ABSENT' ? 'bg-red-100 text-red-600' :
                          record.status === 'LATE' ? 'bg-amber-100 text-amber-600' :
                          'bg-blue-100 text-blue-600'
                        }`}>
                          {record.status === 'PRESENT' && <CheckCircle className="w-4 h-4" />}
                          {record.status === 'ABSENT' && <XCircle className="w-4 h-4" />}
                          {record.status === 'LATE' && <Clock className="w-4 h-4" />}
                          {record.status === 'EXCUSED' && <Calendar className="w-4 h-4" />}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{record.subject?.name}</p>
                          <p className="text-xs text-slate-500">{record.class?.name} • {formatDate(record.date)}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant={
                          record.status === 'PRESENT' ? 'success' :
                          record.status === 'ABSENT' ? 'danger' :
                          record.status === 'LATE' ? 'warning' : 'info'
                        } dot className="text-xs">
                          {record.status}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Marks */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Award className="w-5 h-5" />
              Recent Marks
            </CardTitle>
            <CardDescription>Last 5 marks entries</CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/student/marks')}>
            View All
          </Button>
        </CardHeader>
        <CardContent>
          {recentMarks.length === 0 ? (
            <div className="p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No marks records</h3>
              <p className="text-slate-500">Your marks will appear here once published.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Exam</th>
                    <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Subject</th>
                    <th className="text-right py-3 px-4 text-sm font-medium text-slate-500">Obtained / Max</th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Percentage</th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Grade</th>
                    <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentMarks.map((record) => {
                    const percentage = calculatePercentage(record.marksObtained, record.maxMarks);
                    const grade = calculateGrade(percentage);
                    const isPass = percentage >= (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40);

                    return (
                      <tr key={record.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="py-3 px-4 text-sm font-medium text-slate-900">{record.exam?.name}</td>
                        <td className="py-3 px-4 text-sm text-slate-600">{record.subject?.name}</td>
                        <td className="py-3 px-4 text-sm text-right font-mono">{record.marksObtained} / {record.maxMarks}</td>
                        <td className="py-3 px-4 text-sm text-center font-mono font-medium">{percentage.toFixed(1)}%</td>
                        <td className="py-3 px-4 text-sm text-center">
                          <Badge className={
                            grade === 'O' ? 'text-purple-600 bg-purple-100' :
                            grade === 'A+' ? 'text-blue-600 bg-blue-100' :
                            grade === 'A' ? 'text-cyan-600 bg-cyan-100' :
                            grade === 'B+' ? 'text-green-600 bg-green-100' :
                            grade === 'B' ? 'text-emerald-600 bg-emerald-100' :
                            grade === 'C' ? 'text-amber-600 bg-amber-100' :
                            grade === 'D' ? 'text-orange-600 bg-orange-100' :
                            'text-red-600 bg-red-100'
                          }>
                            {grade}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-sm text-center">
                          <Badge variant={isPass ? 'success' : 'danger'} dot className="text-xs">
                            {isPass ? 'Pass' : 'Fail'}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};