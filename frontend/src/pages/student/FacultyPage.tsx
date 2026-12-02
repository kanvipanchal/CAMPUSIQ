import React, { useState, useEffect } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';
import { User, Mail, Phone, Building, Award, BookOpen, Briefcase, Calendar, ChevronDown, ChevronUp } from 'lucide-react';
import type { Faculty, Subject } from '../../types';

export const FacultyPage = () => {
  const { error } = useToast();
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [expandedFaculty, setExpandedFaculty] = useState<string | null>(null);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [facultyRes, subjectsRes] = await Promise.all([
        campusApi.getMyFaculty(),
        campusApi.getMySubjects(),
      ]);

      if (facultyRes.success && facultyRes.data) {
        setFacultyList(facultyRes.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch faculty data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getFacultySubjects = (facultyId: string) => {
    return subjects.filter(s => s.faculty?.id === facultyId);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Faculty</h1>
            <p className="text-slate-500 mt-1">View your assigned faculty members and their details</p>
          </div>
        </div>
        <div className="space-y-4">
          {[1, 2, 3].map(i => (
            <Card key={i} className="animate-pulse"><CardContent className="p-6 h-32" /></Card>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Faculty</h1>
          <p className="text-slate-500 mt-1">View your assigned faculty members and their details</p>
        </div>
      </div>

      {facultyList.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <div className="w-20 h-20 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
              <User className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-lg font-medium text-slate-900 mb-1">No faculty assigned</h3>
            <p className="text-slate-500">You don't have any faculty assigned for the current semester.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {facultyList.map((faculty) => {
            const facultySubjects = getFacultySubjects(faculty.id);

            return (
              <Card key={faculty.id} className="group border border-slate-200 hover:border-primary-300 transition-colors">
                <CardContent className="p-6">
                  <button
                    onClick={() => setExpandedFaculty(expandedFaculty === faculty.id ? null : faculty.id)}
                    className="w-full flex items-center gap-4 hover:bg-slate-50 rounded-lg p-2 transition-colors -m-2"
                  >
                    <div className="w-16 h-16 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-bold text-xl flex-shrink-0">
                      {faculty.firstName.charAt(0)}{faculty.lastName.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold text-slate-900 group-hover:text-primary-600 transition-colors truncate">
                        {faculty.firstName} {faculty.lastName}
                      </h3>
                      <div className="flex flex-wrap gap-2 mt-1 text-sm text-slate-500">
                        <Badge variant="secondary">{faculty.employeeId}</Badge>
                        <Badge variant="info">{faculty.designation}</Badge>
                        <Badge variant="outline">{faculty.department}</Badge>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-sm text-slate-500 flex-shrink-0">
                      <div className="flex items-center gap-1">
                        <Mail className="w-4 h-4" />
                        <span className="truncate max-w-[200px]">{faculty.email}</span>
                      </div>
                      {faculty.phone && (
                        <div className="flex items-center gap-1">
                          <Phone className="w-4 h-4" />
                          <span>{faculty.phone}</span>
                        </div>
                      )}
                      <ChevronDown className={`w-5 h-5 transition-transform ${expandedFaculty === faculty.id ? 'rotate-180' : ''}`} />
                    </div>
                  </button>

                  {expandedFaculty === faculty.id && (
                    <div className="mt-4 pt-4 border-t animate-slideDown">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                        <div className="space-y-3">
                          <div>
                            <p className="text-xs text-slate-500">Employee ID</p>
                            <p className="font-medium text-slate-900">{faculty.employeeId}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Designation</p>
                            <p className="font-medium text-slate-900">{faculty.designation}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Department</p>
                            <p className="font-medium text-slate-900">{faculty.department}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Joining Date</p>
                            <p className="font-medium text-slate-900">{faculty.joiningDate ? faculty.joiningDate.split('T')[0] : 'Not available'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Status</p>
                            <Badge variant={faculty.isActive ? 'success' : 'danger'} dot>
                              {faculty.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                        </div>

                        <div className="space-y-3">
                          <div>
                            <p className="text-xs text-slate-500">Email</p>
                            <p className="font-medium text-slate-900">{faculty.email}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Phone</p>
                            <p className="font-medium text-slate-900">{faculty.phone || 'Not provided'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Qualification</p>
                            <p className="font-medium text-slate-900">{faculty.qualification || 'Not specified'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Experience</p>
                            <p className="font-medium text-slate-900">{faculty.experience ? `${faculty.experience} years` : 'Not specified'}</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Specialization</p>
                            <p className="font-medium text-slate-900">{faculty.specialization || 'Not specified'}</p>
                          </div>
                        </div>

                        <div>
                          <p className="text-xs text-slate-500 mb-2">Subjects Teaching ({facultySubjects.length})</p>
                          {facultySubjects.length === 0 ? (
                            <p className="text-sm text-slate-500">No subjects assigned</p>
                          ) : (
                            <div className="space-y-2">
                              {facultySubjects.map((subject) => (
                                <div key={subject.id} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                                  <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2">
                                      <div className="w-8 h-8 rounded-lg bg-green-100 flex items-center justify-center text-green-600">
                                        <BookOpen className="w-4 h-4" />
                                      </div>
                                      <div>
                                        <p className="font-medium text-slate-900 text-sm">{subject.name}</p>
                                        <p className="text-xs text-slate-500">{subject.code} • {subject.credits} credits</p>
                                      </div>
                                    </div>
                                    <Badge variant="info" className="text-xs">Sem {subject.semester}</Badge>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};