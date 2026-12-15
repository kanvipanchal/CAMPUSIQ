import React, { useState, useEffect } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Plus, UserCheck, Users, BookOpen, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { getInitials } from '../../utils';
import type { Faculty, Class, Subject, FacultyAssignment } from '../../types';

interface AssignmentFormData {
  facultyId: string;
  classId: string;
  subjectId: string;
  academicYear: string;
  semester: number;
  isClassTeacher: boolean;
}

const initialFormData: AssignmentFormData = {
  facultyId: '',
  classId: '',
  subjectId: '',
  academicYear: '',
  semester: 1,
  isClassTeacher: false,
};

export const AssignFacultyPage = () => {
  const { success, error } = useToast();
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [facultyList, setFacultyList] = useState<Faculty[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filteredSubjects, setFilteredSubjects] = useState<Subject[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingAssignments, setIsLoadingAssignments] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [formData, setFormData] = useState<AssignmentFormData>(initialFormData);
  const [errors, setErrors] = useState<Partial<Record<keyof AssignmentFormData, string>>>({});

  // Fetch all data on mount
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const [facultyRes, classesRes, subjectsRes, assignmentsRes] = await Promise.all([
          campusApi.getFaculty({ limit: 100, filters: { isActive: true } }),
          campusApi.getClasses({ limit: 500, filters: { isActive: true } }),
          campusApi.getSubjects({ limit: 200, filters: { isActive: true } }),
          campusApi.getFacultyAssignments(),
        ]);

        if (facultyRes.success && facultyRes.data) {
          setFacultyList(facultyRes.data.data);
        }
        if (classesRes.success && classesRes.data) {
          setClasses(classesRes.data.data);
        }
        if (subjectsRes.success && subjectsRes.data) {
          setSubjects(subjectsRes.data.data);
        }
        if (assignmentsRes.success && assignmentsRes.data) {
          setAssignments(assignmentsRes.data);
        }
      } catch (err) {
        error('Error', err instanceof Error ? err.message : 'Failed to fetch data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [error]);

  // Filter subjects when class changes
  useEffect(() => {
    if (formData.classId) {
      const classSubjects = subjects.filter(s => s.classId === formData.classId);
      setFilteredSubjects(classSubjects);
      // Reset subject if it doesn't belong to the selected class
      if (formData.subjectId && !classSubjects.find(s => s.id === formData.subjectId)) {
        setFormData(prev => ({ ...prev, subjectId: '' }));
      }
    } else {
      setFilteredSubjects([]);
      setFormData(prev => ({ ...prev, subjectId: '' }));
    }
  }, [formData.classId, formData.subjectId, subjects]);

  const validateField = (name: keyof AssignmentFormData, value: string | number | boolean): string | undefined => {
    switch (name) {
      case 'facultyId':
        if (!value) return 'Faculty is required';
        break;
      case 'classId':
        if (!value) return 'Class is required';
        break;
      case 'subjectId':
        if (!value) return 'Subject is required';
        break;
      case 'academicYear':
        if (!value) return 'Academic year is required';
        break;
      case 'semester':
        if (!value || (typeof value === 'number' && (value < 1 || value > 8))) return 'Semester must be between 1-8';
        break;
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let newValue: string | number | boolean = value;

    if (type === 'checkbox') {
      newValue = (e.target as HTMLInputElement).checked;
    }

    if (name === 'classId') {
      const selectedClass = classes.find(classItem => classItem.id === value);
      const selectedFaculty = facultyList.find(member => member.id === formData.facultyId);
      setFormData(prev => ({
        ...prev,
        classId: value,
        semester: selectedClass?.semester ?? 1,
        academicYear: selectedClass?.academicYear ?? '',
        facultyId: selectedFaculty && selectedFaculty.department !== selectedClass?.department ? '' : prev.facultyId,
        subjectId: '',
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: newValue }));
    }

    if (errors[name as keyof AssignmentFormData]) {
      setErrors(prev => ({ ...prev, [name]: undefined }));
    }

    const fieldError = validateField(name as keyof AssignmentFormData, newValue);
    if (fieldError) {
      setErrors(prev => ({ ...prev, [name]: fieldError }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Partial<Record<keyof AssignmentFormData, string>> = {};

    (Object.keys(formData) as Array<keyof AssignmentFormData>).forEach(key => {
      const fieldError = validateField(key, formData[key]);
      if (fieldError) newErrors[key] = fieldError;
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      error('Validation Error', 'Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await campusApi.assignFaculty({
        facultyId: formData.facultyId,
        classId: formData.classId,
        subjectId: formData.subjectId,
        academicYear: formData.academicYear,
        semester: Number(formData.semester),
        isClassTeacher: formData.isClassTeacher,
      });

      if (response.success) {
        success('Success', 'Faculty assigned successfully!');
        setIsModalOpen(false);
        setFormData(initialFormData);
        setErrors({});

        // Refresh assignments
        const assignmentsRes = await campusApi.getFacultyAssignments();
        if (assignmentsRes.success && assignmentsRes.data) {
          setAssignments(assignmentsRes.data);
        }
      } else {
        error('Error', response.message || 'Failed to assign faculty');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };


  const handleDelete = async () => {
    if (!deleteId) return;

    setIsDeleting(true);
    try {
      const response = await campusApi.deleteFacultyAssignment(deleteId);

      if (response.success) {
        success('Deleted', 'Assignment removed successfully');
        setAssignments(prev => prev.filter(a => a.id !== deleteId));
      } else {
        error('Error', response.message || 'Failed to delete assignment');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsDeleting(false);
      setDeleteId(null);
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

  const findFaculty = (id: string) => facultyList.find(f => f.id === id);
  const findClass = (id: string) => classes.find(c => c.id === id);
  const findSubject = (id: string) => subjects.find(s => s.id === id);
  const selectedClass = classes.find(classItem => classItem.id === formData.classId);
  const availableFaculty = selectedClass
    ? facultyList.filter(member => member.department === selectedClass.department)
    : facultyList;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Assign Faculty</h1>
            <p className="text-slate-500 mt-1">Assign faculty members to classes and subjects</p>
          </div>
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 h-96">
            <div className="h-full w-full bg-slate-200 rounded"></div>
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
          <h1 className="text-2xl font-bold text-slate-900">Assign Faculty</h1>
          <p className="text-slate-500 mt-1">Assign faculty members to classes and subjects</p>
        </div>
        <Button variant="primary" onClick={() => { setFormData(initialFormData); setErrors({}); setIsModalOpen(true); }}>
          <Plus className="w-4 h-4 mr-2" />
          New Assignment
        </Button>
      </div>

      {/* Assignments Table */}
      <Card>
        <CardHeader>
          <CardTitle>Current Assignments</CardTitle>
          <CardDescription>View and manage faculty-class-subject assignments</CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {isLoadingAssignments ? (
            <div className="p-8 text-center">
              <Spinner size="lg" className="mx-auto mb-4" />
              <p className="text-slate-500">Loading assignments...</p>
            </div>
          ) : assignments.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Users className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No assignments yet</h3>
              <p className="text-slate-500">Click "New Assignment" to assign a faculty member to a class and subject.</p>
            </div>
          ) : (
            <Table<FacultyAssignment>
              columns={[
                {
                  key: 'faculty',
                  header: 'Faculty',
                  render: (assignment) => {
                    const faculty = findFaculty(assignment.facultyId);
                    return (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-green-600 font-medium">
                          {faculty ? getInitials(faculty.firstName, faculty.lastName) : '?'}
                        </div>
                        <div>
                          <p className="font-medium text-slate-900">
                            {faculty ? `${faculty.firstName} ${faculty.lastName}` : 'Unknown Faculty'}
                          </p>
                          <p className="text-xs text-slate-500">{faculty?.employeeId || assignment.facultyId}</p>
                        </div>
                      </div>
                    );
                  }
                },
                {
                  key: 'class',
                  header: 'Class',
                  render: (assignment) => {
                    const classItem = findClass(assignment.classId);
                    return classItem ? (
                      <>
                        <p className="font-medium text-slate-900">{classItem.name}</p>
                        <p className="text-xs text-slate-500">{classItem.code}</p>
                      </>
                    ) : (
                      <span className="text-slate-500">Unknown Class</span>
                    );
                  }
                },
                {
                  key: 'subject',
                  header: 'Subject',
                  render: (assignment) => {
                    const subject = findSubject(assignment.subjectId);
                    return subject ? (
                      <>
                        <p className="font-medium text-slate-900">{subject.name}</p>
                        <p className="text-xs text-slate-500">{subject.code}</p>
                      </>
                    ) : (
                      <span className="text-slate-500">Unknown Subject</span>
                    );
                  }
                },
                { key: 'academicYear', header: 'Academic Year' },
                {
                  key: 'semester',
                  header: 'Semester',
                  render: (assignment) => <Badge variant="info">Sem {assignment.semester}</Badge>
                },
                {
                  key: 'role',
                  header: 'Role',
                  render: (assignment) => (
                    <Badge variant={assignment.isClassTeacher ? 'success' : 'secondary'}>
                      {assignment.isClassTeacher ? 'Class Teacher' : 'Subject Teacher'}
                    </Badge>
                  )
                },
                {
                  key: 'actions',
                  header: 'Actions',
                  className: 'text-right',
                  render: (assignment) => (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setDeleteId(assignment.id); }}
                      aria-label="Remove assignment"
                      className="text-red-500 hover:text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )
                }
              ]}
              data={assignments}
              keyExtractor={(a) => a.id}
              hoverable
            />
          )}
        </CardContent>
      </Card>

      {/* New Assignment Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="lg">
        <ModalHeader>
          <ModalTitle>Assign Faculty</ModalTitle>
          <ModalDescription>
            Assign a faculty member to teach a specific subject in a class
          </ModalDescription>
        </ModalHeader>
        <ModalContent>
          <form id="assign-faculty-form" onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Faculty *"
                name="facultyId"
                value={formData.facultyId}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.facultyId}
                options={availableFaculty.map(f => ({ value: f.id, label: `${f.firstName} ${f.lastName} (${f.employeeId}) - ${f.department}` }))}
                placeholder="Select faculty member"
              />
              <Select
                label="Class *"
                name="classId"
                value={formData.classId}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.classId}
                options={classes.map(c => ({ value: c.id, label: `${c.name} (${c.code}) - ${c.department} Sem ${c.semester}` }))}
                placeholder="Select class"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Subject *"
                name="subjectId"
                value={formData.subjectId}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.subjectId}
                options={filteredSubjects.map(s => ({ value: s.id, label: `${s.name} (${s.code}) - ${s.credits} credits` }))}
                placeholder="Select subject"
                disabled={filteredSubjects.length === 0}
              />
              <Select
                label="Academic Year *"
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.academicYear}
                options={formData.academicYear ? [{ value: formData.academicYear, label: formData.academicYear }] : getAcademicYearOptions()}
                placeholder="Select a class first"
                disabled={!formData.classId}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Semester *"
                name="semester"
                value={String(formData.semester)}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.semester}
                options={formData.classId ? [{ value: String(formData.semester), label: `Semester ${formData.semester}` }] : getSemesterOptions()}
                placeholder="Select a class first"
                disabled={!formData.classId}
              />
              <div className="flex items-center gap-3 pt-6">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="isClassTeacher"
                    checked={formData.isClassTeacher}
                    onChange={handleChange}
                    className="w-4 h-4 rounded border-slate-300 text-primary-500 focus:ring-primary-500"
                  />
                  <span className="text-sm text-slate-700">Assign as Class Teacher</span>
                </label>
              </div>
            </div>

            {formData.classId && filteredSubjects.length === 0 && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm text-amber-800">
                No subjects found for the selected class. Please add subjects to this class first.
              </div>
            )}
          </form>
        </ModalContent>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="assign-faculty-form" isLoading={isSubmitting}>
            <UserCheck className="w-4 h-4 mr-2" />
            Assign Faculty
          </Button>
        </ModalFooter>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)}>
        <ModalHeader>
          <ModalTitle>Remove Assignment</ModalTitle>
          <ModalDescription>
            Are you sure you want to remove this faculty assignment? This action cannot be undone.
          </ModalDescription>
        </ModalHeader>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setDeleteId(null)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} isLoading={isDeleting}>
            Remove Assignment
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};