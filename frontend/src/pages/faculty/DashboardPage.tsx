import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Users, BookOpen, Award, AlertTriangle, TrendingUp, Plus } from 'lucide-react';
import { formatDate, formatRelativeTime } from '../../utils';
import { Link } from 'react-router-dom';
import type { Class, Subject, Attendance, Marks, Activity } from '../../types';

export const DashboardPage = () => {
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [stats, setStats] = useState<{
    myClasses: number;
    mySubjects: number;
    totalStudents: number;
    pendingAttendance: number;
    pendingMarks: number;
    recentActivity?: Activity[];
  } | null>(null);
  const [myClasses, setMyClasses] = useState<Class[]>([]);
  const [mySubjects, setMySubjects] = useState<Subject[]>([]);
  const [recentAttendance, setRecentAttendance] = useState<Attendance[]>([]);
  const [recentMarks, setRecentMarks] = useState<Marks[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [statsRes, classesRes, subjectsRes, attendanceRes, marksRes] = await Promise.all([
        campusApi.getFacultyStats(),
        campusApi.getMyClasses(),
        campusApi.getMySubjects(),
        campusApi.getMyAttendance({ limit: 5, facultyId: 'current-faculty-id' }),
        campusApi.getMyMarks({ limit: 5, facultyId: 'current-faculty-id' }),
      ]);

      if (statsRes.success && statsRes.data) {
        setStats(statsRes.data);
      }
      if (classesRes.success && classesRes.data) {
        setMyClasses(classesRes.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setMySubjects(subjectsRes.data);
      }
      if (attendanceRes.success && attendanceRes.data) {
        setRecentAttendance(attendanceRes.data.data);
      }
      if (marksRes.success && marksRes.data) {
        setRecentMarks(marksRes.data.data);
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

  const handleMarkAttendance = (subjectId: string, classId: string) => {
    navigate(`/faculty/mark-attendance?subjectId=${subjectId}&classId=${classId}`);
  };

  const handleEnterMarks = (subjectId: string, classId: string) => {
    navigate(`/faculty/enter-marks?subjectId=${subjectId}&classId=${classId}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
            <p className="text-slate-500 mt-1">Welcome back! Here's your overview.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
          {[1, 2, 3, 4, 5].map(i => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6 h-24" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-slate-500 mt-1">Welcome back! Here's an overview of your classes and activities.</p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">My Classes</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats?.myClasses || 0}</p>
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
                <p className="text-sm font-medium text-slate-500">My Subjects</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats?.mySubjects || 0}</p>
              </div>
              <div className="p-3 bg-green-100 rounded-xl text-green-600">
                <BookOpen className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Total Students</p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{stats?.totalStudents || 0}</p>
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
                <p className="text-sm font-medium text-slate-500">Pending Attendance</p>
                <p className="mt-2 text-3xl font-bold text-amber-600">{stats?.pendingAttendance || 0}</p>
              </div>
              <div className="p-3 bg-amber-100 rounded-xl text-amber-600">
                <Calendar className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">Pending Marks</p>
                <p className="mt-2 text-3xl font-bold text-red-600">{stats?.pendingMarks || 0}</p>
              </div>
              <div className="p-3 bg-red-100 rounded-xl text-red-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions & My Classes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Quick Actions
            </CardTitle>
            <CardDescription>Common tasks and shortcuts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/mark-attendance')}
              leftIcon={<Calendar className="w-4 h-4" />}
            >
              Mark Attendance
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/enter-marks')}
              leftIcon={<Award className="w-4 h-4" />}
            >
              Enter Marks
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/attendance-history')}
              leftIcon={<BookOpen className="w-4 h-4" />}
            >
              Attendance History
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/marks-history')}
              leftIcon={<Award className="w-4 h-4" />}
            >
              Marks History
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/my-classes')}
              leftIcon={<Users className="w-4 h-4" />}
            >
              View My Classes
            </Button>
            <Button
              variant="outline"
              fullWidth
              onClick={() => navigate('/faculty/my-subjects')}
              leftIcon={<BookOpen className="w-4 h-4" />}
            >
              View My Subjects
            </Button>
          </CardContent>
        </Card>

        {/* My Classes */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                My Classes
              </CardTitle>
              <CardDescription>Classes assigned to you this semester</CardDescription>
            </div>
            <Link to="/faculty/my-classes">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {myClasses.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <Users className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No classes assigned</h3>
                <p className="text-slate-500">You don't have any classes assigned for the current semester.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {myClasses.slice(0, 5).map((cls) => (
                  <div key={cls.id} className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer" onClick={() => navigate(`/faculty/class/${cls.id}`)}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center text-primary-600 font-bold">
                          {cls.code.split(' ')[0].charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">{cls.name}</p>
                          <p className="text-sm text-slate-500">{cls.code} • {cls.department} • Sem {cls.semester}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="info">{cls.students?.length || 0} students</Badge>
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); handleMarkAttendance(cls.subjects?.[0]?.id || '', cls.id); }}>
                          <Calendar className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); handleEnterMarks(cls.subjects?.[0]?.id || '', cls.id); }}>
                          <Award className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {myClasses.length > 5 && (
                  <Link to="/faculty/my-classes">
                    <Button variant="outline" fullWidth size="sm">View all {myClasses.length} classes</Button>
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* My Subjects & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* My Subjects */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                My Subjects
              </CardTitle>
              <CardDescription>Subjects you're teaching this semester</CardDescription>
            </div>
            <Link to="/faculty/my-subjects">
              <Button variant="outline" size="sm">View All</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {mySubjects.length === 0 ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No subjects assigned</h3>
                <p className="text-slate-500">You don't have any subjects assigned for the current semester.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {mySubjects.slice(0, 5).map((subject) => (
                  <div key={subject.id} className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium text-slate-900">{subject.name}</p>
                        <p className="text-sm text-slate-500">{subject.code} • {subject.credits} credits • Sem {subject.semester}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="secondary">{subject.class?.name || 'N/A'}</Badge>
                        <Button variant="outline" size="sm" onClick={() => handleMarkAttendance(subject.id, subject.classId)}>
                          <Calendar className="w-4 h-4" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => handleEnterMarks(subject.id, subject.classId)}>
                          <Award className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                {mySubjects.length > 5 && (
                  <Link to="/faculty/my-subjects">
                    <Button variant="outline" fullWidth size="sm">View all {mySubjects.length} subjects</Button>
                  </Link>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5" />
                Recent Activity
              </CardTitle>
              <CardDescription>Latest updates from your classes</CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            {(!stats?.recentActivity || stats.recentActivity.length === 0) ? (
              <div className="p-8 text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No recent activity</h3>
                <p className="text-slate-500">Activity will appear here when you mark attendance or enter marks.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {stats.recentActivity.slice(0, 8).map((activity) => (
                  <div key={activity.id} className="flex items-start gap-3 p-3 bg-slate-50 rounded-lg">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      activity.type === 'ATTENDANCE' ? 'bg-blue-100 text-blue-600' :
                      activity.type === 'MARKS' ? 'bg-green-100 text-green-600' :
                      activity.type === 'REGISTRATION' ? 'bg-purple-100 text-purple-600' :
                      'bg-amber-100 text-amber-600'
                    }`}>
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                      <p className="text-xs text-slate-500 truncate">{activity.description}</p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 flex-shrink-0">
                      <span>{formatRelativeTime(activity.timestamp || new Date())}</span>
                      {activity.userName && <span>by {activity.userName}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};