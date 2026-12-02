import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Users, BookOpen, Calendar, Award, ChevronRight } from 'lucide-react';
import type { Class } from '../../types';

export const MyClassesPage = () => {
  const navigate = useNavigate();
  const { error } = useToast();
  const [classes, setClasses] = useState<Class[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchClasses = async () => {
    setIsLoading(true);
    try {
      const response = await campusApi.getMyClasses('current-faculty-id');
      if (response.success && response.data) {
        setClasses(response.data);
      } else {
        error('Error', response.message || 'Failed to fetch classes');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchClasses();
  }, [error]);

  const handleViewStudents = (classId: string) => {
    navigate(`/faculty/class/${classId}/students`);
  };

  const handleMarkAttendance = (classItem: Class) => {
    const subjectId = classItem.subjects?.[0]?.id || '';
    navigate(`/faculty/mark-attendance?subjectId=${subjectId}&classId=${classItem.id}`);
  };

  const handleEnterMarks = (classItem: Class) => {
    const subjectId = classItem.subjects?.[0]?.id || '';
    navigate(`/faculty/enter-marks?subjectId=${subjectId}&classId=${classItem.id}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Classes</h1>
            <p className="text-slate-500 mt-1">View all classes assigned to you</p>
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
          <h1 className="text-2xl font-bold text-slate-900">My Classes</h1>
          <p className="text-slate-500 mt-1">View and manage all classes assigned to you</p>
        </div>
      </div>

      {/* Classes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {classes.length === 0 ? (
          <div className="col-span-full">
            <Card className="text-center py-16">
              <CardContent>
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <Users className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No classes assigned</h3>
                <p className="text-slate-500">You don't have any classes assigned for the current semester.</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          classes.map((cls) => (
            <Card key={cls.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-lg">
                        {cls.code.split(' ')[0].charAt(0)}
                      </div>
                      <div>
                        <CardTitle className="text-lg">{cls.name}</CardTitle>
                        <p className="text-sm text-slate-500">{cls.code}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Badge variant="info">Sem {cls.semester}</Badge>
                      <span>{cls.department}</span>
                      <span>•</span>
                      <span>{cls.academicYear}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Stats */}
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{cls.students?.length || 0}</p>
                    <p className="text-xs text-slate-500">Students</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{cls.subjects?.length || 0}</p>
                    <p className="text-xs text-slate-500">Subjects</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{cls.facultyId ? 1 : 0}</p>
                    <p className="text-xs text-slate-500">Teachers</p>
                  </div>
                </div>

                {/* Subjects */}
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">Subjects</p>
                  <div className="flex flex-wrap gap-2">
                    {cls.subjects?.slice(0, 4).map((subject) => (
                      <Badge key={subject.id} variant="secondary" className="text-xs">
                        {subject.code}
                      </Badge>
                    ))}
                    {(cls.subjects?.length || 0) > 4 && (
                      <Badge variant="secondary" className="text-xs">
                        +{(cls.subjects?.length || 0) - 4} more
                      </Badge>
                    )}
                    {(!cls.subjects || cls.subjects.length === 0) && (
                      <span className="text-xs text-slate-400">No subjects assigned</span>
                    )}
                  </div>
                </div>

                {/* Class Teacher */}
                {cls.faculty && (
                  <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-100">
                    <Users className="w-4 h-4 text-green-600" />
                    <span className="text-sm text-green-800">
                      Class Teacher: {cls.faculty.firstName} {cls.faculty.lastName}
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => handleViewStudents(cls.id)}
                    leftIcon={<Users className="w-3 h-3" />}
                  >
                    View Students
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => handleMarkAttendance(cls)}
                    leftIcon={<Calendar className="w-3 h-3" />}
                  >
                    Attendance
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => handleEnterMarks(cls)}
                    leftIcon={<Award className="w-3 h-3" />}
                  >
                    Marks
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};