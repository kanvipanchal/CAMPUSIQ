import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { BookOpen, Calendar, Award, Users, ChevronRight } from 'lucide-react';
import type { Subject, Class } from '../../types';

export const MySubjectsPage = () => {
  const navigate = useNavigate();
  const { error } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSubjects = async () => {
    setIsLoading(true);
    try {
      const response = await campusApi.getMySubjects('current-faculty-id');
      if (response.success && response.data) {
        setSubjects(response.data);
      } else {
        error('Error', response.message || 'Failed to fetch subjects');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSubjects();
  }, [error]);

  const handleMarkAttendance = (subject: Subject) => {
    navigate(`/faculty/mark-attendance?subjectId=${subject.id}&classId=${subject.classId}`);
  };

  const handleEnterMarks = (subject: Subject) => {
    navigate(`/faculty/enter-marks?subjectId=${subject.id}&classId=${subject.classId}`);
  };

  const handleViewStudents = (subject: Subject) => {
    navigate(`/faculty/class/${subject.classId}/students?subjectId=${subject.id}`);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Subjects</h1>
            <p className="text-slate-500 mt-1">View all subjects assigned to you</p>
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
          <h1 className="text-2xl font-bold text-slate-900">My Subjects</h1>
          <p className="text-slate-500 mt-1">View and manage all subjects assigned to you</p>
        </div>
      </div>

      {/* Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.length === 0 ? (
          <div className="col-span-full">
            <Card className="text-center py-16">
              <CardContent>
                <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-slate-400" />
                </div>
                <h3 className="text-lg font-medium text-slate-900 mb-1">No subjects assigned</h3>
                <p className="text-slate-500">You don't have any subjects assigned for the current semester.</p>
              </CardContent>
            </Card>
          </div>
        ) : (
          subjects.map((subject) => (
            <Card key={subject.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600">
                        <BookOpen className="w-5 h-5" />
                      </div>
                      <div>
                        <CardTitle className="text-lg">{subject.name}</CardTitle>
                        <p className="text-sm text-slate-500">{subject.code}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-500">
                      <Badge variant="info">{subject.credits} Credits</Badge>
                      <span>Sem {subject.semester}</span>
                      <span>•</span>
                      <span>{subject.academicYear}</span>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Class Info */}
                <div className="p-3 bg-slate-50 rounded-lg">
                  <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">Class</p>
                  <p className="font-medium text-slate-900">{subject.class?.name || 'N/A'}</p>
                  <p className="text-xs text-slate-500">{subject.class?.code || ''} • {subject.class?.department || ''} • Sem {subject.class?.semester || ''}</p>
                </div>

                {/* Stats */}
                <div className="grid grid-cols-2 gap-4 text-center">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{subject.class?.students?.length || 0}</p>
                    <p className="text-xs text-slate-500">Students</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-2xl font-bold text-slate-900">{subject.isActive ? 'Active' : 'Inactive'}</p>
                    <p className="text-xs text-slate-500">Status</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    variant="primary"
                    size="sm"
                    fullWidth
                    onClick={() => handleMarkAttendance(subject)}
                    leftIcon={<Calendar className="w-3 h-3" />}
                  >
                    Attendance
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    fullWidth
                    onClick={() => handleEnterMarks(subject)}
                    leftIcon={<Award className="w-3 h-3" />}
                  >
                    Marks
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    fullWidth
                    onClick={() => handleViewStudents(subject)}
                    leftIcon={<Users className="w-3 h-3" />}
                  >
                    Students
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