import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { campusApi } from '../../services/campusApi';
import type { Class, Course, Department, Student } from '../../types';

interface StudentForm {
  firstName: string;
  lastName: string;
  phone: string;
  studentId: string;
  rollNumber: string;
  department: string;
  semester: string;
  academicYear: string;
  batch: string;
  classId: string;
}

export const EditStudentPage = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { success, error } = useToast();
  const [form, setForm] = useState<StudentForm | null>(null);
  const [student, setStudent] = useState<Student | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [courseId, setCourseId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const [studentResponse, departmentResponse, courseResponse, classResponse] = await Promise.all([
          campusApi.getStudent(id),
          campusApi.getDepartments(),
          campusApi.getCourses(),
          campusApi.getClasses({ limit: 500 }),
        ]);
        if (!studentResponse.success || !studentResponse.data) throw new Error(studentResponse.message || 'Student not found');
        if (!departmentResponse.success || !departmentResponse.data) throw new Error(departmentResponse.message || 'Departments could not be loaded');
        if (!courseResponse.success || !courseResponse.data) throw new Error(courseResponse.message || 'Courses could not be loaded');
        if (!classResponse.success || !classResponse.data) throw new Error(classResponse.message || 'Classes could not be loaded');
        const loadedStudent = studentResponse.data;
        setStudent(loadedStudent);
        setDepartments(departmentResponse.data);
        setCourses(courseResponse.data);
        setClasses(classResponse.data.data);
        setCourseId(loadedStudent.class?.courseId || '');
        setForm({
          firstName: loadedStudent.firstName,
          lastName: loadedStudent.lastName,
          phone: loadedStudent.phone || '',
          studentId: loadedStudent.studentId,
          rollNumber: loadedStudent.rollNumber,
          department: loadedStudent.department,
          semester: String(loadedStudent.semester),
          academicYear: loadedStudent.academicYear,
          batch: loadedStudent.batch,
          classId: loadedStudent.classId,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'An unexpected error occurred';
        setLoadError(message);
        error('Unable to load student', message);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [id, error]);

  const matchingCourses = courses.filter(course => course.department === form?.department);
  const matchingClasses = classes.filter(classItem =>
    classItem.department === form?.department &&
    (courseId ? classItem.courseId === courseId : !classItem.courseId || !matchingCourses.length) &&
    (!form?.semester || classItem.semester === Number(form.semester)),
  );

  const change = (name: keyof StudentForm, value: string) => {
    setForm(current => current ? { ...current, [name]: value } : current);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const response = await campusApi.updateStudent(id, {
        firstName: form.firstName,
        lastName: form.lastName,
        phone: form.phone || undefined,
        studentId: form.studentId,
        rollNumber: form.rollNumber,
        department: form.department,
        semester: Number(form.semester),
        academicYear: form.academicYear,
        batch: form.batch,
        classId: form.classId,
      });
      if (!response.success) throw new Error(response.message || 'Student update failed');
      success('Saved', 'Student details updated');
      navigate('/admin/manage-students');
    } catch (err) {
      error('Unable to save student', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;
  if (!form || !student) {
    return (
      <div className="space-y-4 p-8 text-center">
        <p className="text-red-600">{loadError || 'Student record is unavailable.'}</p>
        <Button type="button" variant="outline" onClick={() => navigate('/admin/manage-students')}>Back to Students</Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Edit Student</h1>
          <p className="mt-1 text-slate-500">{student.email}</p>
        </div>
        <Button type="button" variant="outline" onClick={() => navigate('/admin/manage-students')}>
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Students
        </Button>
      </div>
      <Card>
        <CardHeader><CardTitle>Student and Academic Details</CardTitle></CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <Input label="First name" value={form.firstName} onChange={event => change('firstName', event.target.value)} required />
            <Input label="Last name" value={form.lastName} onChange={event => change('lastName', event.target.value)} required />
            <Input label="Student ID" value={form.studentId} onChange={event => change('studentId', event.target.value)} required />
            <Input label="Roll number" value={form.rollNumber} onChange={event => change('rollNumber', event.target.value)} required />
            <Input label="Phone" value={form.phone} onChange={event => change('phone', event.target.value)} />
            <Select
              label="Department"
              value={form.department}
              onChange={event => {
                const nextDepartment = event.target.value;
                setCourseId('');
                setForm(current => current ? { ...current, department: nextDepartment, classId: '' } : current);
              }}
              options={departments.map(department => ({ value: department.name, label: department.name }))}
              placeholder="Select department"
            />
            <Select
              label="Course"
              value={courseId}
              onChange={event => {
                setCourseId(event.target.value);
                setForm(current => current ? { ...current, semester: '1', classId: '' } : current);
              }}
              options={matchingCourses.map(course => ({ value: course.id, label: `${course.name} (${course.code})` }))}
              placeholder="Select course"
            />
            <Select
              label="Semester"
              value={form.semester}
              onChange={event => {
                const semester = event.target.value;
                const classItem = classes.find(item =>
                  item.department === form.department &&
                  (courseId ? item.courseId === courseId : !item.courseId) &&
                  item.semester === Number(semester),
                );
                setForm(current => current ? {
                  ...current,
                  semester,
                  classId: classItem?.id || '',
                  academicYear: classItem?.academicYear || current.academicYear,
                  batch: classItem?.batch || current.batch,
                } : current);
              }}
              options={Array.from({ length: (courses.find(course => course.id === courseId)?.semesterCount || 8) }, (_, index) => ({
                value: String(index + 1), label: `Semester ${index + 1}`,
              }))}
            />
            <Select
              label="Class"
              value={form.classId}
              onChange={event => {
                const classItem = classes.find(item => item.id === event.target.value);
                setForm(current => current && classItem ? {
                  ...current,
                  classId: classItem.id,
                  semester: String(classItem.semester),
                  academicYear: classItem.academicYear,
                  batch: classItem.batch,
                } : current);
              }}
              options={matchingClasses.map(classItem => ({ value: classItem.id, label: `${classItem.name} (${classItem.code})` }))}
              placeholder="Select class"
            />
            <Input label="Academic year" value={form.academicYear} onChange={event => change('academicYear', event.target.value)} required />
            <Input label="Batch" value={form.batch} onChange={event => change('batch', event.target.value)} required />
          </div>
          <div className="flex justify-end gap-3">
            <Button type="button" variant="secondary" onClick={() => navigate('/admin/manage-students')}>Cancel</Button>
            <Button type="submit" variant="primary" isLoading={saving} disabled={!form.classId}>Save Changes</Button>
          </div>
        </CardContent>
      </Card>
    </form>
  );
};
