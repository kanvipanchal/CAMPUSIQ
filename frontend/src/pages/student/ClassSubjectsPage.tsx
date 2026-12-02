import React, { useState, useEffect } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { Users, BookOpen, Award, Building, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import { formatDate } from '../../utils';
import type { Class, Subject, Faculty, Student } from '../../types';

export const ClassSubjectsPage = () => {
  const { error } = useToast();
  const [currentClass, setCurrentClass] = useState<Class | null>(null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classmates, setClassmates] = useState<Student[]>([]);
  const [classTeacher, setClassTeacher] = useState<Faculty | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [classRes, subjectsRes, classmatesRes] = await Promise.all([
        campusApi.getMyClass(),
        campusApi.getMySubjects(),
        campusApi.getMyClassmates(),
      ]);

      if (classRes.success && classRes.data) {
        setCurrentClass(classRes.data);
        if (classRes.data.faculty) {
          setClassTeacher(classRes.data.faculty);
        }
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
      if (classmatesRes.success && classmatesRes.data) {
        setClassmates(classmatesRes.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch class data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Class & Subjects</h1>
            <p className="text-slate-500 mt-1">View your class details, subjects, and classmates</p>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Card className="animate-pulse"><CardContent className="p-6 h-64" /></Card>
          <Card className="animate-pulse"><CardContent className="p-6 h-64" /></Card>
          <Card className="animate-pulse lg:col-span-2"><CardContent className="p-6 h-64" /></Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Class & Subjects</h1>
          <p className="text-slate-500 mt-1">View your class details, subjects, and classmates</p>
        </div>
      </div>

      {/* Class Overview */}
      <Card className="bg-gradient-to-r from-primary-50 to-primary-100 border-primary-200">
        <CardContent className="p-6">
          {currentClass ? (
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-6">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-xl bg-primary-600 flex items-center justify-center text-white font-bold text-2xl">
                  {currentClass.code.split(' ')[0].charAt(0)}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900">{currentClass.name}</h2>
                  <p className="text-slate-600">{currentClass.code} • {currentClass.department}</p>
                  <p className="text-sm text-slate-500">Semester {currentClass.semester} • {currentClass.academicYear}</p>
                </div>
              </div>
              <div className="text-center p-4 bg-white rounded-lg border">
                <p className="text-3xl font-bold text-slate-900">{currentClass.students?.length || classmates.length}</p>
                <p className="text-sm text-slate-500">Classmates</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg border">
                <p className="text-3xl font-bold text-primary-600">{subjects.length}</p>
                <p className="text-sm text-slate-500">Subjects</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg border">
                <p className="text-3xl font-bold text-green-600">{currentClass.faculty ? 1 : 0}</p>
                <p className="text-sm text-slate-500">Class Teacher</p>
              </div>
              <div className="text-center p-4 bg-white rounded-lg border">
                <p className="text-3xl font-bold text-amber-600">{currentClass.totalCredits || 0}</p>
                <p className="text-sm text-slate-500">Total Credits</p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12">
              <div className="w-20 h-20 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Users className="w-10 h-10 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No class assigned</h3>
              <p className="text-slate-500">You are not assigned to any class for the current semester.</p>
            </div>
          )}
        </CardContent>
      </Card>

      {currentClass && (
        <>
          {/* Class Teacher */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="w-5 h-5" />
                Class Teacher
              </CardTitle>
            </CardHeader>
            <CardContent>
              {classTeacher ? (
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-lg">
                  <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-bold text-xl">
                    {classTeacher.firstName.charAt(0)}{classTeacher.lastName.charAt(0)}
                  </div>
                  <div className="flex-1">
                    <h3 className="font-semibold text-slate-900">{classTeacher.firstName} {classTeacher.lastName}</h3>
                    <p className="text-sm text-slate-500">{classTeacher.employeeId} • {classTeacher.department}</p>
                    <p className="text-sm text-slate-500">{classTeacher.email} • {classTeacher.phone || 'No phone'}</p>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Badge variant="info">{classTeacher.designation}</Badge>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                    <Shield className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">No class teacher assigned</h3>
                  <p className="text-slate-500">A class teacher will be assigned soon.</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Subjects */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                My Subjects ({subjects.length})
              </CardTitle>
              <CardDescription>Subjects for the current semester</CardDescription>
            </CardHeader>
            <CardContent>
              {subjects.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                    <BookOpen className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">No subjects assigned</h3>
                  <p className="text-slate-500">Subjects will appear here once assigned.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {subjects.map((subject, index) => (
                    <div
                      key={subject.id}
                      className="group border border-slate-200 rounded-lg overflow-hidden hover:border-primary-300 transition-colors"
                    >
                      <button
                        onClick={() => setExpandedSubject(expandedSubject === subject.id ? null : subject.id)}
                        className="w-full p-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-lg bg-green-100 flex items-center justify-center text-green-600 flex-shrink-0">
                            <BookOpen className="w-6 h-6" />
                          </div>
                          <div>
                            <h4 className="font-medium text-slate-900 group-hover:text-primary-600 transition-colors">{subject.name}</h4>
                            <p className="text-sm text-slate-500">{subject.code} • {subject.credits} credits • Sem {subject.semester}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm text-slate-500">
                          <Badge variant="secondary">{subject.type}</Badge>
                          {subject.faculty && (
                            <span className="flex items-center gap-1">
                              <User className="w-3 h-3" />
                              {subject.faculty.firstName} {subject.faculty.lastName}
                            </span>
                          )}
                          <ChevronDown className={`w-5 h-5 transition-transform ${expandedSubject === subject.id ? 'rotate-180' : ''}`} />
                        </div>
                      </button>

                      {expandedSubject === subject.id && (
                        <div className="px-4 pb-4 border-t bg-slate-50 animate-slideDown">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4">
                            <div className="space-y-1">
                              <p className="text-xs text-slate-500">Subject Type</p>
                              <p className="font-medium text-slate-900">{subject.type}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-slate-500">Credits</p>
                              <p className="font-medium text-slate-900">{subject.credits}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-slate-500">Semester</p>
                              <p className="font-medium text-slate-900">Sem {subject.semester}</p>
                            </div>
                            <div className="space-y-1">
                              <p className="text-xs text-slate-500">Faculty</p>
                              <p className="font-medium text-slate-900">{subject.faculty ? `${subject.faculty.firstName} ${subject.faculty.lastName}` : 'Not assigned'}</p>
                            </div>
                          </div>
                          {subject.faculty && (
                            <div className="pt-4 border-t">
                              <p className="text-sm font-medium text-slate-700 mb-2">Faculty Details</p>
                              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                                <div>
                                  <p className="text-slate-500">Employee ID</p>
                                  <p className="font-medium">{subject.faculty.employeeId}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Email</p>
                                  <p className="font-medium">{subject.faculty.email}</p>
                                </div>
                                <div>
                                  <p className="text-slate-500">Phone</p>
                                  <p className="font-medium">{subject.faculty.phone || 'Not provided'}</p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Classmates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Classmates ({classmates.length})
              </CardTitle>
              <CardDescription>Students in your class</CardDescription>
            </CardHeader>
            <CardContent>
              {classmates.length === 0 ? (
                <div className="text-center py-12">
                  <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                    <Users className="w-8 h-8 text-slate-400" />
                  </div>
                  <h3 className="text-lg font-medium text-slate-900 mb-1">No classmates found</h3>
                  <p className="text-slate-500">No other students are enrolled in this class yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-slate-200">
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Student</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Student ID</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Roll Number</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Email</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-slate-500">Phone</th>
                        <th className="text-center py-3 px-4 text-sm font-medium text-slate-500">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classmates.map((student) => (
                        <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium text-sm">
                                {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                              </div>
                              <div>
                                <p className="font-medium text-slate-900">{student.firstName} {student.lastName}</p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-sm">
                            <code className="bg-slate-100 px-2 py-0.5 rounded">{student.studentId}</code>
                          </td>
                          <td className="py-3 px-4 text-sm text-slate-600">{student.rollNumber || '-'}</td>
                          <td className="py-3 px-4 text-sm text-slate-600">{student.email}</td>
                          <td className="py-3 px-4 text-sm text-slate-600">{student.phone || '-'}</td>
                          <td className="py-3 px-4 text-center">
                            <Badge variant={student.isActive ? 'success' : 'danger'} dot className="text-xs">
                              {student.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};