import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import {
  Users,
  UserPlus,
  GraduationCap,
  BookOpen,
  TrendingUp,
  ArrowUpRight,
  Clock,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { cn, formatRelativeTime, getInitials, getRoleBadgeColor } from '../../utils';
import type { Student, Faculty } from '../../types';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: string;
  trendUp?: boolean;
  color: 'primary' | 'green' | 'blue' | 'purple' | 'orange';
  link?: string;
}

const StatCard = ({ title, value, icon, trend, trendUp, color, link }: StatCardProps) => {
  const colors = {
    primary: 'bg-primary-500 text-white',
    green: 'bg-green-500 text-white',
    blue: 'bg-blue-500 text-white',
    purple: 'bg-purple-500 text-white',
    orange: 'bg-orange-500 text-white',
  };

  const bgColors = {
    primary: 'bg-primary-100 text-primary-600',
    green: 'bg-green-100 text-green-600',
    blue: 'bg-blue-100 text-blue-600',
    purple: 'bg-purple-100 text-purple-600',
    orange: 'bg-orange-100 text-orange-600',
  };

  return (
    <Card hover className="h-full">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
            {trend && (
              <div className="mt-2 flex items-center gap-1">
                <span className={cn('text-xs font-medium', trendUp ? 'text-green-600' : 'text-red-600')}>
                  {trendUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3 rotate-180" />}
                  {trend}
                </span>
              </div>
            )}
          </div>
          <div className={cn('p-3 rounded-xl', colors[color])}>
            {icon}
          </div>
        </div>
        {link && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <Link to={link} className="text-sm font-medium text-primary-500 hover:text-primary-600 flex items-center gap-1">
              View Details
              <ArrowUpRight className="w-3 h-3" />
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  )};

const RecentActivity = ({ activities }: { activities: Array<{ id: string; type: string; title: string; description: string; timestamp: string }> }) => {
  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'ATTENDANCE':
        return <Clock className="w-4 h-4 text-blue-500" />;
      case 'MARKS':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'REGISTRATION':
        return <UserPlus className="w-4 h-4 text-purple-500" />;
      case 'ANNOUNCEMENT':
        return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      default:
        return <Clock className="w-4 h-4 text-slate-500" />;
    }
};

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Latest system activities</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.length === 0 ? (
            <div className="text-center py-8 text-slate-500">
              <Clock className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>No recent activity</p>
            </div>
          ) : (
            activities.map((activity) => (
              <div key={activity.id} className="flex items-start gap-4 p-3 hover:bg-slate-50 rounded-lg transition-colors">
                <div className="p-2 bg-slate-100 rounded-lg">{getActivityIcon(activity.type)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-900">{activity.title}</p>
                  <p className="text-sm text-slate-500 mt-0.5">{activity.description}</p>
                  <p className="text-xs text-slate-400 mt-1">{formatRelativeTime(activity.timestamp)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const DashboardPage = () => {
  const { user } = useAuth();
  const { info } = useToast();
  const welcomeName = user?.firstName?.trim() || 'Administrator';
  const [stats, setStats] = useState<{
    totalStudents: number;
    totalFaculty: number;
    totalClasses: number;
    totalSubjects: number;
  } | null>(null);
  const [recentStudents, setRecentStudents] = useState<Student[]>([]);
  const [recentFaculty, setRecentFaculty] = useState<Faculty[]>([]);
  const [activities, setActivities] = useState<Array<{ id: string; type: string; title: string; description: string; timestamp: string }>>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, studentsRes, facultyRes] = await Promise.all([
          campusApi.getAdminStats(),
          campusApi.getStudents({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
          campusApi.getFaculty({ limit: 5, sortBy: 'createdAt', sortOrder: 'desc' }),
        ]);

        if (statsRes.success && statsRes.data) {
          setStats(statsRes.data);
        }
        if (studentsRes.success && studentsRes.data) {
          setRecentStudents(studentsRes.data.data);
        }
        if (facultyRes.success && facultyRes.data) {
          setRecentFaculty(facultyRes.data.data);
        }

        // Mock activities
        setActivities([
          { id: '1', type: 'REGISTRATION', title: 'New student registered', description: 'Arjun Singh enrolled in B.Tech CSE 3rd Year', timestamp: new Date(Date.now() - 3600000).toISOString() },
          { id: '2', type: 'ATTENDANCE', title: 'Attendance marked', description: 'Database Management Systems - 42/45 present', timestamp: new Date(Date.now() - 7200000).toISOString() },
          { id: '3', type: 'MARKS', title: 'Marks published', description: 'Computer Networks Midterm marks published', timestamp: new Date(Date.now() - 10800000).toISOString() },
          { id: '4', type: 'REGISTRATION', title: 'New faculty added', description: 'Prof. Priya Sharma joined as Associate Professor', timestamp: new Date(Date.now() - 86400000).toISOString() },
        ]);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardContent className="p-6">
                <div className="h-4 bg-slate-200 rounded w-1/4 mb-4" />
                <div className="h-8 bg-slate-200 rounded w-1/2" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="animate-pulse"><CardContent className="p-6 h-64"><div /></CardContent></Card>
          <Card className="animate-pulse"><CardContent className="p-6 h-64"><div /></CardContent></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Welcome Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {welcomeName}!</h1>
          <p className="text-slate-500 mt-1">Here's what's happening with your campus today.</p>
        </div>
        <div className="flex gap-3">
          <Link to="/admin/register-student">
            <Button variant="outline">
              <UserPlus className="w-4 h-4 mr-2" />
              Register Student
            </Button>
          </Link>
          <Link to="/admin/register-faculty">
            <Button variant="primary">
              <UserPlus className="w-4 h-4 mr-2" />
              Register Faculty
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Total Students"
          value={stats?.totalStudents || 0}
          icon={<Users className="w-6 h-6" />}
          trend="+12 this month"
          trendUp
          color="primary"
          link="/admin/manage-students"
        />
        <StatCard
          title="Total Faculty"
          value={stats?.totalFaculty || 0}
          icon={<GraduationCap className="w-6 h-6" />}
          trend="+3 this month"
          trendUp
          color="green"
          link="/admin/manage-faculty"
        />
        <StatCard
          title="Active Classes"
          value={stats?.totalClasses || 0}
          icon={<BookOpen className="w-6 h-6" />}
          color="blue"
          link="/admin/manage-classes"
        />
        <StatCard
          title="Subjects"
          value={stats?.totalSubjects || 0}
          icon={<TrendingUp className="w-6 h-6" />}
          color="purple"
          link="/admin/manage-subjects"
        />
      </div>

      {/* Quick Actions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions */}
        <div className="lg:col-span-1 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>Common administrative tasks</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link to="/admin/register-student" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <UserPlus className="w-5 h-5" />
                  Register New Student
                </Button>
              </Link>
              <Link to="/admin/register-faculty" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <GraduationCap className="w-5 h-5" />
                  Register New Faculty
                </Button>
              </Link>
              <Link to="/admin/assign-faculty" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <Users className="w-5 h-5" />
                  Assign Faculty to Classes
                </Button>
              </Link>
              <Link to="/admin/manage-marks" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <CheckCircle className="w-5 h-5" />
                  Manage Marks
                </Button>
              </Link>
              <Link to="/admin/attendance-reports" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <Clock className="w-5 h-5" />
                  Attendance Reports
                </Button>
              </Link>
              <Link to="/admin/marks-reports" className="w-full">
                <Button variant="outline" fullWidth className="justify-start gap-3">
                  <TrendingUp className="w-5 h-5" />
                  Marks Reports
                </Button>
              </Link>
            </CardContent>
          </Card>

          {/* System Status */}
          <Card>
            <CardHeader>
              <CardTitle>System Status</CardTitle>
              <CardDescription>Current system health</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Database</span>
                <Badge variant="success" dot>Online</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">API Server</span>
                <Badge variant="success" dot>Healthy</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Storage</span>
                <Badge variant="warning" dot>72% Used</Badge>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Active Users</span>
                <Badge variant="info" dot={true}>{(stats?.totalStudents || 0) + (stats?.totalFaculty || 0)}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent Students & Faculty */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Students</CardTitle>
                <CardDescription>Latest student registrations</CardDescription>
              </div>
              <Link to="/admin/manage-students">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentStudents.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Users className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No students registered yet</p>
                  </div>
                ) : (
                  recentStudents.map((student) => (
                    <Link
                      key={student.id}
                      to={`/admin/students/${student.id}`}
                      className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">
                        {getInitials(student.firstName, student.lastName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{student.firstName} {student.lastName}</p>
                        <p className="text-xs text-slate-500">{student.studentId} • {student.department} • Sem {student.semester}</p>
                      </div>
                      <Badge variant="info">{student.batch}</Badge>
                    </Link>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle>Recent Faculty</CardTitle>
                <CardDescription>Latest faculty registrations</CardDescription>
              </div>
              <Link to="/admin/manage-faculty">
                <Button variant="outline" size="sm">View All</Button>
              </Link>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {recentFaculty.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <GraduationCap className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>No faculty registered yet</p>
                  </div>
                ) : (
                  recentFaculty.map((faculty) => (
                    <Link
                      key={faculty.id}
                      to={`/admin/faculty/${faculty.id}`}
                      className="flex items-center gap-4 p-3 hover:bg-slate-50 rounded-lg transition-colors"
                    >
                      <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-medium">
                        {getInitials(faculty.firstName, faculty.lastName)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{faculty.firstName} {faculty.lastName}</p>
                        <p className="text-xs text-slate-500">{faculty.employeeId} • {faculty.department} • {faculty.designation}</p>
                      </div>
                      <Badge variant="success">{faculty.designation}</Badge>
                    </Link>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity */}
      <RecentActivity activities={activities} />
    </div>
  );
};