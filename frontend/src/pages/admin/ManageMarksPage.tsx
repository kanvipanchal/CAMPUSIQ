import React, { useState, useEffect, useCallback } from 'react';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFooter } from '../../components/ui/Table';
import { Badge } from '../../components/ui/Badge';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Search, Filter, Plus, Edit, Eye, Download, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { formatDate, calculatePercentage, getGrade } from '../../utils';
import type { Marks, Student, Subject, Class, ExamType } from '../../types';

const examTypes: ExamType[] = ['MIDTERM', 'FINAL', 'QUIZ', 'ASSIGNMENT', 'PROJECT', 'PRACTICAL', 'VIVA'];

export const ManageMarksPage = () => {
  const { success, error } = useToast();
  const [marks, setMarks] = useState<Marks[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [classes, setClasses] = useState<Class[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  const [queryParams, setQueryParams] = useState({
    page: 1,
    limit: 10,
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
  });

  const [filters, setFilters] = useState({
    classId: '',
    subjectId: '',
    examType: '',
    academicYear: '',
    semester: '',
  });

  const [selectedMarks, setSelectedMarks] = useState<Marks | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [mode, setMode] = useState<'view' | 'edit' | 'create'>('view');

  const [formData, setFormData] = useState({
    studentId: '',
    subjectId: '',
    examType: 'MIDTERM' as ExamType,
    marksObtained: '',
    maxMarks: '100',
    examDate: new Date().toISOString().split('T')[0],
    academicYear: '',
    semester: 1,
    remarks: '',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const params = {
        ...queryParams,
        filters: {
          classId: filters.classId || undefined,
          subjectId: filters.subjectId || undefined,
          examType: filters.examType || undefined,
          academicYear: filters.academicYear || undefined,
          semester: filters.semester ? parseInt(filters.semester) : undefined,
        },
      };

      const [marksRes, studentsRes, subjectsRes, classesRes] = await Promise.all([
        campusApi.getMarks(params),
        campusApi.getStudents({ limit: 500, filters: { isActive: true } }),
        campusApi.getSubjects({ limit: 200, filters: { isActive: true } }),
        campusApi.getClasses({ limit: 100, filters: { isActive: true } }),
      ]);

      if (marksRes.success && marksRes.data) {
        setMarks(marksRes.data.data);
        setTotalItems(marksRes.data.total);
        setTotalPages(marksRes.data.totalPages);
      }
      if (studentsRes.success && studentsRes.data) {
        setStudents(studentsRes.data.data);
      }
      if (subjectsRes.success && subjectsRes.data) {
        setSubjects(subjectsRes.data.data);
      }
      if (classesRes.success && classesRes.data) {
        setClasses(classesRes.data.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  }, [queryParams, filters, error]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setQueryParams(prev => ({ ...prev, search: e.target.value, page: 1 }));
  };

  const handleFilterChange = (key: string, value: string) => {
    setFilters(prev => ({ ...prev, [key]: value }));
    setQueryParams(prev => ({ ...prev, page: 1 }));
  };

  const handleSort = (sortBy: string) => {
    setQueryParams(prev => ({
      ...prev,
      sortBy,
      sortOrder: prev.sortBy === sortBy && prev.sortOrder === 'asc' ? 'desc' : 'asc',
    }));
  };

  const handlePageChange = (page: number) => {
    setQueryParams(prev => ({ ...prev, page }));
  };

  const handleOpenModal = (mode: 'view' | 'edit' | 'create', marksRecord?: Marks) => {
    setMode(mode);
    if (mode === 'create') {
      setFormData({
        studentId: '',
        subjectId: '',
        examType: 'MIDTERM',
        marksObtained: '',
        maxMarks: '100',
        examDate: new Date().toISOString().split('T')[0],
        academicYear: '',
        semester: 1,
        remarks: '',
      });
      setErrors({});
    } else if (marksRecord) {
      setSelectedMarks(marksRecord);
      setFormData({
        studentId: marksRecord.studentId,
        subjectId: marksRecord.subjectId,
        examType: marksRecord.examType,
        marksObtained: String(marksRecord.obtainedMarks),
        maxMarks: String(marksRecord.maxMarks),
        examDate: (marksRecord.examDate || marksRecord.createdAt).split('T')[0],
        academicYear: marksRecord.academicYear || marksRecord.subject?.academicYear || '',
        semester: marksRecord.semester || marksRecord.subject?.semester || 1,
        remarks: marksRecord.remarks || '',
      });
      setErrors({});
    }
    setIsModalOpen(true);
  };

  const validateField = (name: string, value: string): string | undefined => {
    switch (name) {
      case 'studentId':
        if (!value) return 'Student is required';
        break;
      case 'subjectId':
        if (!value) return 'Subject is required';
        break;
      case 'marksObtained':
        if (!value) return 'Marks obtained is required';
        const obtained = parseFloat(value);
        if (isNaN(obtained) || obtained < 0) return 'Marks must be a positive number';
        break;
      case 'maxMarks':
        if (!value) return 'Max marks is required';
        const max = parseFloat(value);
        if (isNaN(max) || max <= 0) return 'Max marks must be greater than 0';
        break;
      case 'examDate':
        if (!value) return 'Exam date is required';
        break;
      case 'academicYear':
        if (!value) return 'Academic year is required';
        break;
      case 'semester':
        if (!value || parseInt(value) < 1 || parseInt(value) > 8) return 'Semester must be between 1-8';
        break;
    }
    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'studentId') {
      const student = students.find(item => item.id === value);
      setFormData(prev => ({
        ...prev,
        studentId: value,
        subjectId: '',
        academicYear: student?.academicYear || prev.academicYear,
        semester: student?.semester || prev.semester,
      }));
    } else if (name === 'subjectId') {
      const subject = subjects.find(item => item.id === value);
      setFormData(prev => ({
        ...prev,
        subjectId: value,
        academicYear: subject?.academicYear || prev.academicYear,
        semester: subject?.semester || prev.semester,
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }

    if (errors[name]) {
      setErrors(prev => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }

    const error = validateField(name, value);
    if (error) {
      setErrors(prev => ({ ...prev, [name]: error }));
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    Object.keys(formData).forEach(key => {
      const error = validateField(key, String(formData[key as keyof typeof formData]));
      if (error) newErrors[key] = error;
    });

    // Cross-field validation
    if (formData.marksObtained && formData.maxMarks) {
      const obtained = parseFloat(formData.marksObtained);
      const max = parseFloat(formData.maxMarks);
      if (obtained > max) {
        newErrors.marksObtained = 'Marks obtained cannot exceed max marks';
      }
    }
    const selectedStudent = students.find(student => student.id === formData.studentId);
    const selectedSubject = subjects.find(subject => subject.id === formData.subjectId);
    if (selectedStudent && selectedSubject && selectedStudent.classId !== selectedSubject.classId) {
      newErrors.subjectId = "Select a subject from the student's class";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const availableSubjects = mode === 'create'
    ? subjects.filter(subject => {
        const student = students.find(item => item.id === formData.studentId);
        return !student || subject.classId === student.classId;
      })
    : subjects.filter(subject => subject.classId === students.find(item => item.id === formData.studentId)?.classId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      error('Validation Error', 'Please fix the errors in the form');
      return;
    }

    setIsSubmitting(true);
    try {
      let response;
      if (mode === 'create') {
        const selectedSubject = subjects.find(subject => subject.id === formData.subjectId);
        if (!selectedSubject) {
          error('Error', 'Select a subject assigned to a class');
          return;
        }
        response = await campusApi.addMarks({
          subjectId: formData.subjectId,
          classId: selectedSubject.classId,
          examType: formData.examType,
          maxMarks: parseFloat(formData.maxMarks),
          examDate: formData.examDate,
          academicYear: formData.academicYear,
          semester: formData.semester,
          records: [{
            studentId: formData.studentId,
            obtainedMarks: parseFloat(formData.marksObtained),
            remarks: formData.remarks || undefined,
          }],
        });
      } else if (mode === 'edit' && selectedMarks) {
        response = await campusApi.updateMarks(selectedMarks.id, {
          obtainedMarks: parseFloat(formData.marksObtained),
          maxMarks: parseFloat(formData.maxMarks),
          examDate: formData.examDate,
          remarks: formData.remarks || undefined,
        });
      }

      if (response?.success) {
        success('Success', mode === 'create' ? 'Marks added successfully!' : 'Marks updated successfully!');
        setIsModalOpen(false);
        fetchData();
      } else {
        error('Error', response?.message || 'Failed to save marks');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const findStudent = (id: string) => students.find(s => s.id === id);
  const findSubject = (id: string) => subjects.find(s => s.id === id);
  const findClass = (id: string) => classes.find(c => c.id === id);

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

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manage Marks</h1>
            <p className="text-slate-500 mt-1">View and manage student marks</p>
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
          <h1 className="text-2xl font-bold text-slate-900">Manage Marks</h1>
          <p className="text-slate-500 mt-1">View and manage student marks</p>
        </div>
        <Button variant="primary" onClick={() => handleOpenModal('create')}>
          <Plus className="w-4 h-4 mr-2" />
          Add Marks
        </Button>
      </div>

      {/* Search & Filters */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
              <Input
                placeholder="Search by student name, subject..."
                value={queryParams.search}
                onChange={handleSearch}
                className="pl-10"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <Select
                label="Class"
                value={filters.classId}
                onChange={(e) => handleFilterChange('classId', e.target.value)}
                options={classes.map(c => ({ value: c.id, label: `${c.name} (${c.code})` }))}
                placeholder="All Classes"
                className="w-48"
              />
              <Select
                label="Subject"
                value={filters.subjectId}
                onChange={(e) => handleFilterChange('subjectId', e.target.value)}
                options={subjects.map(s => ({ value: s.id, label: `${s.name} (${s.code})` }))}
                placeholder="All Subjects"
                className="w-48"
              />
              <Select
                label="Exam Type"
                value={filters.examType}
                onChange={(e) => handleFilterChange('examType', e.target.value)}
                options={examTypes.map(t => ({ value: t, label: t }))}
                placeholder="All Types"
                className="w-40"
              />
              <Select
                label="Academic Year"
                value={filters.academicYear}
                onChange={(e) => handleFilterChange('academicYear', e.target.value)}
                options={getAcademicYearOptions()}
                placeholder="All Years"
                className="w-40"
              />
              <Select
                label="Semester"
                value={filters.semester}
                onChange={(e) => handleFilterChange('semester', e.target.value)}
                options={getSemesterOptions()}
                placeholder="All Semesters"
                className="w-40"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Marks Table */}
      <Card>
        <CardContent className="p-0">
          {marks.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <FileText className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No marks records found</h3>
              <p className="text-slate-500">Try adjusting your search or filters, or add new marks.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Subject</TableHead>
                    <TableHead>
                      <button
                        onClick={() => handleSort('examType')}
                        className="flex items-center gap-1 hover:text-primary-500 transition-colors"
                      >
                        Exam Type
                        {queryParams.sortBy === 'examType' && (
                          queryParams.sortOrder === 'asc' ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </TableHead>
                    <TableHead>Marks</TableHead>
                    <TableHead>Percentage</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead>Exam Date</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {marks.map((mark) => {
                    const student = findStudent(mark.studentId);
                    const subject = findSubject(mark.subjectId);
                    const percentage = calculatePercentage(mark.obtainedMarks, mark.maxMarks);
                    const grade = getGrade(percentage);

                    return (
                      <TableRow key={mark.id} hover>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium text-xs">
                              {student ? student.firstName[0] + student.lastName[0] : '?'}
                            </div>
                            <div>
                              <p className="font-medium text-slate-900 text-sm">
                                {student ? `${student.firstName} ${student.lastName}` : 'Unknown Student'}
                              </p>
                              <p className="text-xs text-slate-500">{student?.studentId || mark.studentId}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {subject ? (
                            <>
                              <p className="font-medium text-slate-900 text-sm">{subject.name}</p>
                              <p className="text-xs text-slate-500">{subject.code}</p>
                            </>
                          ) : (
                            <span className="text-slate-500 text-sm">Unknown Subject</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Badge variant="info">{mark.examType}</Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-sm">{mark.obtainedMarks} / {mark.maxMarks}</span>
                        </TableCell>
                        <TableCell>
                          <span className="font-medium">{percentage}%</span>
                        </TableCell>
                        <TableCell>
                          <Badge variant={grade.startsWith('A') ? 'success' : grade.startsWith('B') ? 'info' : grade.startsWith('C') ? 'warning' : 'secondary'}>
                            {grade}
                          </Badge>
                        </TableCell>
                        <TableCell>{formatDate(mark.examDate || mark.createdAt)}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenModal('view', mark)}
                              aria-label="View marks"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            {mode !== 'view' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleOpenModal('edit', mark)}
                                aria-label="Edit marks"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Pagination */}
              {totalPages > 1 && (
                <TableFooter>
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-500">
                      Showing {(((queryParams.page ?? 1) - 1) * (queryParams.limit ?? 10)) + 1} to{' '}
                      {Math.min((queryParams.page ?? 1) * (queryParams.limit ?? 10), totalItems)} of {totalItems} records
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange((queryParams.page ?? 1) - 1)}
                        disabled={queryParams.page === 1}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <span className="px-3 text-sm font-medium text-slate-700">
                        Page {queryParams.page} of {totalPages}
                      </span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handlePageChange((queryParams.page ?? 1) + 1)}
                        disabled={queryParams.page === totalPages}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </TableFooter>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Marks Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="lg">
        <ModalHeader>
          <ModalTitle>{mode === 'view' ? 'View Marks' : mode === 'edit' ? 'Edit Marks' : 'Add Marks'}</ModalTitle>
          <ModalDescription>
            {mode === 'view' ? 'View the marks details below' : 'Enter the marks information'}
          </ModalDescription>
        </ModalHeader>
        <ModalContent>
          <form id="marks-form" onSubmit={handleSubmit} className="space-y-6" noValidate>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Student *"
                name="studentId"
                value={formData.studentId}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.studentId}
                options={students.map(s => ({ value: s.id, label: `${s.firstName} ${s.lastName} (${s.studentId}) - ${s.department} Sem ${s.semester}` }))}
                placeholder="Select student"
                disabled={mode === 'view'}
              />
              <Select
                label="Subject *"
                name="subjectId"
                value={formData.subjectId}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.subjectId}
                options={availableSubjects.map(s => ({ value: s.id, label: `${s.name} (${s.code}) - ${s.credits} credits` }))}
                placeholder="Select subject"
                disabled={mode === 'view'}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Select
                label="Exam Type *"
                name="examType"
                value={formData.examType}
                onChange={handleChange}
                onBlur={handleChange}
                options={examTypes.map(t => ({ value: t, label: t }))}
                placeholder="Select exam type"
                disabled={mode === 'view'}
              />
              <Input
                label="Exam Date *"
                name="examDate"
                type="date"
                value={formData.examDate}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.examDate}
                max={new Date().toISOString().split('T')[0]}
                disabled={mode === 'view'}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Input
                label="Marks Obtained *"
                name="marksObtained"
                type="number"
                value={formData.marksObtained}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.marksObtained}
                placeholder="e.g., 85"
                min={0}
                step={0.5}
                disabled={mode === 'view'}
              />
              <Input
                label="Max Marks *"
                name="maxMarks"
                type="number"
                value={formData.maxMarks}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.maxMarks}
                placeholder="e.g., 100"
                min={1}
                step={1}
                disabled={mode === 'view'}
              />
              <Select
                label="Academic Year *"
                name="academicYear"
                value={formData.academicYear}
                onChange={handleChange}
                onBlur={handleChange}
                error={errors.academicYear}
                options={getAcademicYearOptions()}
                placeholder="Select academic year"
                disabled={mode === 'view'}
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
                options={getSemesterOptions()}
                placeholder="Select semester"
                disabled={mode === 'view'}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Remarks</label>
              <textarea
                name="remarks"
                value={formData.remarks}
                onChange={handleChange}
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                disabled={mode === 'view'}
                placeholder="Additional remarks (optional)"
              />
            </div>

            {/* Preview for view mode */}
            {mode !== 'create' && formData.marksObtained && formData.maxMarks && (
              <div className="p-4 bg-slate-50 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-900">Calculated Percentage</p>
                    <p className="text-2xl font-bold text-primary-600">
                      {calculatePercentage(parseFloat(formData.marksObtained), parseFloat(formData.maxMarks))}%
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-slate-900">Grade</p>
                    <Badge variant={
                      getGrade(calculatePercentage(parseFloat(formData.marksObtained), parseFloat(formData.maxMarks))).startsWith('A') ? 'success' :
                      getGrade(calculatePercentage(parseFloat(formData.marksObtained), parseFloat(formData.maxMarks))).startsWith('B') ? 'info' :
                      getGrade(calculatePercentage(parseFloat(formData.marksObtained), parseFloat(formData.maxMarks))).startsWith('C') ? 'warning' : 'secondary'
                    } className="text-lg">
                      {getGrade(calculatePercentage(parseFloat(formData.marksObtained), parseFloat(formData.maxMarks)))}
                    </Badge>
                  </div>
                </div>
              </div>
            )}
          </form>
        </ModalContent>
        {mode !== 'view' && (
          <ModalFooter>
            <Button variant="secondary" onClick={() => setIsModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="marks-form" isLoading={isSubmitting}>
              {mode === 'create' ? 'Add Marks' : 'Update Marks'}
            </Button>
          </ModalFooter>
        )}
      </Modal>
    </div>
  );
};

// Helper icons for sorting
const ChevronUp = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
  </svg>
);

const ChevronDown = ({ className }: { className?: string }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
  </svg>
);