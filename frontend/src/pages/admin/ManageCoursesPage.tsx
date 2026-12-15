import { useCallback, useEffect, useMemo, useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Spinner } from '../../components/ui/Spinner';
import { useToast } from '../../components/ui/Toast';
import { campusApi } from '../../services/campusApi';
import type { Class, Course, Department, Subject } from '../../types';

const emptySubjects = () => Array.from({ length: 6 }, () => ({ name: '', credits: '3' }));

export const ManageCoursesPage = () => {
  const { success, error } = useToast();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [departmentName, setDepartmentName] = useState('');
  const [courseForm, setCourseForm] = useState({
    name: '',
    code: '',
    departmentId: '',
    durationYears: '2',
    semesterCount: '4',
  });
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [selectedSemester, setSelectedSemester] = useState(1);
  const [semesterSubjects, setSemesterSubjects] = useState(emptySubjects);
  const [loading, setLoading] = useState(true);
  const [savingDepartment, setSavingDepartment] = useState(false);
  const [savingCourse, setSavingCourse] = useState(false);
  const [savingSubjects, setSavingSubjects] = useState(false);

  const refreshCatalog = useCallback(async () => {
    const [departmentResponse, courseResponse, classResponse, subjectResponse] = await Promise.all([
      campusApi.getDepartments(),
      campusApi.getCourses(),
      campusApi.getClasses({ limit: 500 }),
      campusApi.getSubjects({ limit: 500 }),
    ]);
    if (!departmentResponse.success || !departmentResponse.data) throw new Error(departmentResponse.message || 'Departments could not be loaded');
    if (!courseResponse.success || !courseResponse.data) throw new Error(courseResponse.message || 'Courses could not be loaded');
    if (!classResponse.success || !classResponse.data) throw new Error(classResponse.message || 'Classes could not be loaded');
    if (!subjectResponse.success || !subjectResponse.data) throw new Error(subjectResponse.message || 'Subjects could not be loaded');
    setDepartments(departmentResponse.data);
    setCourses(courseResponse.data);
    setClasses(classResponse.data.data);
    setSubjects(subjectResponse.data.data);
  }, []);

  useEffect(() => {
    void refreshCatalog()
      .catch(err => error('Unable to load courses', err instanceof Error ? err.message : 'An unexpected error occurred'))
      .finally(() => setLoading(false));
  }, [error, refreshCatalog]);

  const selectedCourse = courses.find(course => course.id === selectedCourseId);
  const semesterClass = useMemo(() => classes.find(classItem =>
    classItem.courseId === selectedCourseId && classItem.semester === selectedSemester,
  ), [classes, selectedCourseId, selectedSemester]);
  const currentSubjects = useMemo(
    () => subjects.filter(subject => subject.classId === semesterClass?.id),
    [semesterClass?.id, subjects],
  );

  const addDepartment = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingDepartment(true);
    try {
      const response = await campusApi.createDepartment(departmentName.trim());
      if (!response.success) throw new Error(response.message || 'Department creation failed');
      setDepartmentName('');
      await refreshCatalog();
      success('Created', 'Department added');
    } catch (err) {
      error('Unable to add department', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setSavingDepartment(false);
    }
  };

  const addCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingCourse(true);
    try {
      const response = await campusApi.createCourse({
        name: courseForm.name.trim(),
        code: courseForm.code.trim().toUpperCase(),
        departmentId: courseForm.departmentId,
        durationYears: Number(courseForm.durationYears),
        semesterCount: Number(courseForm.semesterCount),
      });
      if (!response.success || !response.data) throw new Error(response.message || 'Course creation failed');
      await refreshCatalog();
      setSelectedCourseId(response.data.id);
      setSelectedSemester(1);
      setSemesterSubjects(emptySubjects());
      setCourseForm(current => ({ ...current, name: '', code: '' }));
      success('Created', 'Course added. Add six subjects for each semester below.');
    } catch (err) {
      error('Unable to add course', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setSavingCourse(false);
    }
  };

  const addSubjects = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedCourse) return;
    if (semesterSubjects.some(subject => !subject.name.trim())) {
      error('Subjects required', 'Enter a name for all six semester subjects.');
      return;
    }
    setSavingSubjects(true);
    try {
      const response = await campusApi.createCourseSubjects(
        selectedCourse.id,
        selectedSemester,
        semesterSubjects.map((subject, index) => ({
          name: subject.name.trim(),
          code: `${selectedCourse.code}-S${selectedSemester}${String(index + 1).padStart(2, '0')}`,
          credits: Number(subject.credits) || 3,
        })),
      );
      if (!response.success) throw new Error(response.message || 'Subject creation failed');
      await refreshCatalog();
      setSemesterSubjects(emptySubjects());
      success('Saved', 'Six subjects added to this semester.');
    } catch (err) {
      error('Unable to add subjects', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setSavingSubjects(false);
    }
  };

  if (loading) return <div className="flex justify-center p-12"><Spinner size="lg" /></div>;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Departments & Courses</h1>
        <p className="mt-1 text-slate-500">Manage departments, course duration and semester subjects.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Add Department</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addDepartment} className="flex flex-col gap-3 sm:flex-row">
            <Input
              label="Department name"
              value={departmentName}
              onChange={event => setDepartmentName(event.target.value)}
              placeholder="e.g. Computer Science"
              required
            />
            <Button className="self-end" type="submit" variant="primary" isLoading={savingDepartment}>
              <Plus className="mr-2 h-4 w-4" /> Add Department
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Create Course</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={addCourse} className="grid gap-4 md:grid-cols-2">
            <Input
              label="Course name"
              value={courseForm.name}
              onChange={event => setCourseForm(current => ({ ...current, name: event.target.value }))}
              placeholder="e.g. Master of Computer Applications"
              required
            />
            <Input
              label="Course ID / code"
              value={courseForm.code}
              onChange={event => setCourseForm(current => ({ ...current, code: event.target.value }))}
              placeholder="e.g. MCA"
              maxLength={12}
              required
            />
            <Select
              label="Department"
              value={courseForm.departmentId}
              onChange={event => setCourseForm(current => ({ ...current, departmentId: event.target.value }))}
              options={departments.map(department => ({ value: department.id, label: department.name }))}
              placeholder="Select department"
            />
            <Input
              label="Duration (years)"
              type="number"
              min={1}
              max={10}
              value={courseForm.durationYears}
              onChange={event => setCourseForm(current => ({ ...current, durationYears: event.target.value }))}
              required
            />
            <Input
              label="Number of semesters"
              type="number"
              min={1}
              max={20}
              value={courseForm.semesterCount}
              onChange={event => setCourseForm(current => ({ ...current, semesterCount: event.target.value }))}
              required
            />
            <div className="flex items-end">
              <Button type="submit" variant="primary" isLoading={savingCourse} disabled={!courseForm.departmentId}>
                <Plus className="mr-2 h-4 w-4" /> Create Course
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Course Catalog</CardTitle></CardHeader>
        <CardContent>
          {courses.length === 0 ? (
            <p className="text-sm text-slate-500">No courses have been created yet.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map(course => (
                <button
                  type="button"
                  key={course.id}
                  onClick={() => { setSelectedCourseId(course.id); setSelectedSemester(1); setSemesterSubjects(emptySubjects()); }}
                  className={`rounded-lg border p-4 text-left transition-colors ${selectedCourseId === course.id ? 'border-primary-500 bg-primary-50' : 'border-slate-200 hover:border-slate-300'}`}
                >
                  <div className="flex items-center gap-2 font-semibold text-slate-900">
                    <BookOpen className="h-4 w-4 text-primary-600" /> {course.name}
                  </div>
                  <p className="mt-2 text-sm text-slate-500">{course.code} · {course.department}</p>
                  <p className="text-sm text-slate-500">{course.durationYears} years · {course.semesterCount} semesters</p>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {selectedCourse && (
        <Card>
          <CardHeader>
            <CardTitle>{selectedCourse.name} subjects</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <Select
              label="Semester"
              value={String(selectedSemester)}
              onChange={event => { setSelectedSemester(Number(event.target.value)); setSemesterSubjects(emptySubjects()); }}
              options={Array.from({ length: selectedCourse.semesterCount }, (_, index) => ({
                value: String(index + 1), label: `Semester ${index + 1}`,
              }))}
            />
            {currentSubjects.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead><tr className="border-b text-slate-500"><th className="py-2">Subject</th><th>Subject ID</th><th>Credits</th></tr></thead>
                  <tbody>
                    {currentSubjects.map(subject => (
                      <tr className="border-b last:border-0" key={subject.id}>
                        <td className="py-3">{subject.name}</td><td>{subject.code}</td><td>{subject.credits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <form onSubmit={addSubjects} className="space-y-4">
                <p className="text-sm text-slate-500">Enter exactly six subjects for this semester. Codes are generated from the course ID.</p>
                {semesterSubjects.map((subject, index) => (
                  <div className="grid gap-3 md:grid-cols-[1fr_180px]" key={index}>
                    <Input
                      label={`Subject ${index + 1}`}
                      value={subject.name}
                      onChange={event => setSemesterSubjects(current => current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, name: event.target.value } : item,
                      ))}
                      placeholder="Subject name"
                      required
                    />
                    <Input
                      label="Credits"
                      type="number"
                      min={1}
                      max={20}
                      value={subject.credits}
                      onChange={event => setSemesterSubjects(current => current.map((item, itemIndex) =>
                        itemIndex === index ? { ...item, credits: event.target.value } : item,
                      ))}
                      required
                    />
                  </div>
                ))}
                <Button type="submit" variant="primary" isLoading={savingSubjects} disabled={!semesterClass}>
                  <Plus className="mr-2 h-4 w-4" /> Save Semester Subjects
                </Button>
                {!semesterClass && <p className="text-sm text-red-600">This course has no class configured for the selected semester.</p>}
              </form>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
