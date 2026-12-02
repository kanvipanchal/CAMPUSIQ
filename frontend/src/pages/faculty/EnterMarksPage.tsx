import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { mockApi } from '../../services/mockApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Save, Check, X, ArrowLeft, Filter, Award, AlertTriangle, Trash2, Edit2, Eye } from 'lucide-react';
import { formatDate, calculatePercentage, calculateGrade } from '../../utils';
import type { Student, Marks, Class, Subject, Exam } from '../../types';

export const EnterMarksPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const classId = searchParams.get('classId') || '';
  const subjectId = searchParams.get('subjectId') || '';

  const [students, setStudents] = useState<Student[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [classInfo, setClassInfo] = useState<Class | null>(null);
  const [subjectInfo, setSubjectInfo] = useState<Subject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedExamId, setSelectedExamId] = useState<string>('');
  const [marksData, setMarksData] = useState<Record<string, { obtained: number; max: number }>>({});
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<Marks[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!classId || !subjectId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [studentsRes, classRes, subjectRes, examsRes, marksRes] = await Promise.all([
        mockApi.getStudents({ filters: { classId }, limit: 1000 }),
        mockApi.getClassById(classId),
        mockApi.getSubjectById(subjectId),
        mockApi.getExams({ filters: { subjectId }, limit: 100 }),
        mockApi.getMarks({ filters: { classId, subjectId }, limit: 1000 }),
      ]);

      if (studentsRes.success && studentsRes.data) {
        setStudents(studentsRes.data.data);
        // Initialize marks data
        const initialMarks: Record<string, { obtained: number; max: number }> = {};
        studentsRes.data.data.forEach(student => {
          initialMarks[student.id] = { obtained: 0, max: 100 };
        });
        setMarksData(initialMarks);
      }

      if (classRes.success && classRes.data) {
        setClassInfo(classRes.data);
      }

      if (subjectRes.success && subjectRes.data) {
        setSubjectInfo(subjectRes.data);
      }

      if (examsRes.success && examsRes.data) {
        setExams(examsRes.data);
        // Auto-select first upcoming/past exam
        const sortedExams = [...examsRes.data].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        if (sortedExams.length > 0) {
          setSelectedExamId(sortedExams[0].id);
        }
      }

      if (marksRes.success && marksRes.data) {
        setHistoryRecords(marksRes.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setIsLoading(false);
    }
  }, [classId, subjectId, error]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Load existing marks for selected exam
  useEffect(() => {
    if (!classId || !subjectId || !selectedExamId) return;

    const loadExistingMarks = async () => {
      try {
        const response = await mockApi.getMarks({
          filters: { classId, subjectId, examId: selectedExamId },
          limit: 1000,
        });

        if (response.success && response.data.length > 0) {
          const existingMarks: Record<string, { obtained: number; max: number }> = {};
          response.data.forEach(record => {
            existingMarks[record.studentId] = { obtained: record.marksObtained, max: record.maxMarks };
          });
          setMarksData(prev => ({ ...prev, ...existingMarks }));
        } else {
          // Reset to default
          const defaultMarks: Record<string, { obtained: number; max: number }> = {};
          students.forEach(student => {
            defaultMarks[student.id] = { obtained: 0, max: 100 };
          });
          setMarksData(defaultMarks);
        }
      } catch (err) {
        console.error('Failed to load existing marks:', err);
      }
    };

    loadExistingMarks();
  }, [selectedExamId, classId, subjectId, students]);

  const handleMarksChange = (studentId: string, field: 'obtained' | 'max', value: number) => {
    setMarksData(prev => ({
      ...prev,
      [studentId]: { ...prev[studentId], [field]: Math.max(0, value) },
    }));
  };

  const handleSubmit = async () => {
    if (!selectedExamId) {
      error('Error', 'Please select an exam');
      return;
    }

    const selectedExam = exams.find(e => e.id === selectedExamId);
    if (!selectedExam) {
      error('Error', 'Selected exam not found');
      return;
    }

    // Validate marks
    const invalidMarks = students.filter(student => {
      const mark = marksData[student.id];
      return mark && mark.obtained > mark.max;
    });

    if (invalidMarks.length > 0) {
      error('Error', 'Obtained marks cannot exceed maximum marks for some students');
      return;
    }

    setIsSubmitting(true);
    try {
      const records = students.map(student => ({
        studentId: student.id,
        marksObtained: marksData[student.id]?.obtained || 0,
        maxMarks: marksData[student.id]?.max || 100,
      }));

      const response = await mockApi.enterMarks({
        examId: selectedExamId,
        subjectId,
        classId,
        records,
      });

      if (response.success) {
        success('Success', 'Marks entered successfully!');
        // Refresh history
        const historyRes = await mockApi.getMarks({ filters: { classId, subjectId }, limit: 1000 });
        if (historyRes.success && historyRes.data) {
          setHistoryRecords(historyRes.data);
        }
      } else {
        error('Error', response.message || 'Failed to enter marks');
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'An unexpected error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleViewHistory = async () => {
    setHistoryLoading(true);
    try {
      const response = await mockApi.getMarks({ filters: { classId, subjectId }, limit: 1000 });
      if (response.success && response.data) {
        setHistoryRecords(response.data);
        setShowHistoryModal(true);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const getGradeColor = (grade: string) => {
    switch (grade) {
      case 'O': return 'text-purple-600 bg-purple-100';
      case 'A+': return 'text-blue-600 bg-blue-100';
      case 'A': return 'text-cyan-600 bg-cyan-100';
      case 'B+': return 'text-green-600 bg-green-100';
      case 'B': return 'text-emerald-600 bg-emerald-100';
      case 'C': return 'text-amber-600 bg-amber-100';
      case 'D': return 'text-orange-600 bg-orange-100';
      case 'F': return 'text-red-600 bg-red-100';
      default: return 'text-slate-600 bg-slate-100';
    }
  };

  const selectedExam = exams.find(e => e.id === selectedExamId);

  const goBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Enter Marks</h1>
            <p className="text-slate-500 mt-1">Loading...</p>
          </div>
        </div>
        <Card className="animate-pulse">
          <CardContent className="p-6 h-96" />
        </Card>
      </div>
    );
  }

  if (!classId || !subjectId) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Enter Marks</h1>
            <p className="text-slate-500 mt-1">Please select a class and subject</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <AlertTriangle className="w-16 h-16 mx-auto text-amber-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">No class or subject selected</h3>
            <p className="text-slate-500">Please navigate from My Classes or My Subjects to enter marks.</p>
            <Button variant="primary" onClick={goBack} className="mt-4" leftIcon={<ArrowLeft className="w-4 h-4" />}>
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={goBack} className="hidden sm:flex">
            <ArrowLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Enter Marks</h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
              <Badge variant="secondary">{classInfo?.name} ({classInfo?.code})</Badge>
              <span>•</span>
              <Badge variant="info">{subjectInfo?.name} ({subjectInfo?.code})</Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleViewHistory} leftIcon={<Calendar className="w-4 h-4" />}>
            View History
          </Button>
        </div>
      </div>

      {/* Exam Selector & Summary */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex items-center gap-4 flex-1">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Award className="w-4 h-4 text-slate-400" />
                Exam:
              </label>
              <Select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                placeholder="Select an exam"
                options={exams.map(e => ({ value: e.id, label: `${e.name} (${e.type}) - ${formatDate(e.date)} - ${e.maxMarks} marks` }))}
                className="w-full md:w-80"
              />
            </div>

            {selectedExam && (
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border">
                  <Calendar className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Exam Date</p>
                    <p className="font-medium text-slate-900">{formatDate(selectedExam.date)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border">
                  <Award className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Type</p>
                    <p className="font-medium text-slate-900 capitalize">{selectedExam.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border">
                  <Award className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Max Marks</p>
                    <p className="font-medium text-slate-900">{selectedExam.maxMarks}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg border">
                  <AlertTriangle className="w-5 h-5 text-slate-500" />
                  <div>
                    <p className="text-xs text-slate-500">Passing Marks</p>
                    <p className="font-medium text-slate-900">{selectedExam.passingMarks}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Marks Entry Table */}
      <Card>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No students enrolled</h3>
              <p className="text-slate-500">There are no students enrolled in this class yet.</p>
            </div>
          ) : !selectedExamId ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">Select an exam</h3>
              <p className="text-slate-500">Please select an exam from the dropdown above to enter marks.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Roll No.</TableHead>
                    <TableHead className="w-32">Obtained</TableHead>
                    <TableHead className="w-32">Max Marks</TableHead>
                    <TableHead className="w-32">Percentage</TableHead>
                    <TableHead className="w-32">Grade</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => {
                    const mark = marksData[student.id] || { obtained: 0, max: 100 };
                    const percentage = calculatePercentage(mark.obtained, mark.max);
                    const grade = calculateGrade(percentage);
                    const isPass = percentage >= (selectedExam?.passingMarks ? (selectedExam.passingMarks / selectedExam.maxMarks) * 100 : 40);

                    return (
                      <TableRow key={student.id} hover>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-600 font-medium">
                              {student.firstName.charAt(0)}{student.lastName.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-slate-900">{student.firstName} {student.lastName}</p>
                              <p className="text-xs text-slate-500">{student.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <code className="text-sm bg-slate-100 px-2 py-0.5 rounded">{student.studentId}</code>
                        </TableCell>
                        <TableCell>{student.rollNumber}</TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={mark.obtained}
                            onChange={(e) => handleMarksChange(student.id, 'obtained', parseInt(e.target.value) || 0)}
                            min={0}
                            max={mark.max}
                            className="w-full text-center font-medium"
                          />
                        </TableCell>
                        <TableCell>
                          <Input
                            type="number"
                            value={mark.max}
                            onChange={(e) => handleMarksChange(student.id, 'max', parseInt(e.target.value) || 100)}
                            min={1}
                            className="w-full text-center font-medium"
                          />
                        </TableCell>
                        <TableCell className="font-mono font-medium text-lg">
                          {percentage.toFixed(1)}%
                        </TableCell>
                        <TableCell>
                          <Badge className={getGradeColor(grade)}>{grade}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={isPass ? 'success' : 'danger'} dot>
                            {isPass ? 'Pass' : 'Fail'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>

              {/* Submit Bar */}
              <div className="px-6 py-4 border-t bg-slate-50 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Total: <span className="font-medium">{students.length}</span> students
                  {selectedExam && (
                    <>
                      {' | Pass: '}
                      <span className="font-medium text-green-600">
                        {students.filter(s => {
                          const m = marksData[s.id] || { obtained: 0, max: 100 };
                          const p = calculatePercentage(m.obtained, m.max);
                          return p >= (selectedExam.passingMarks / selectedExam.maxMarks) * 100;
                        }).length}
                      </span>
                      {' / Fail: '}
                      <span className="font-medium text-red-600">
                        {students.filter(s => {
                          const m = marksData[s.id] || { obtained: 0, max: 100 };
                          const p = calculatePercentage(m.obtained, m.max);
                          return p < (selectedExam.passingMarks / selectedExam.maxMarks) * 100;
                        }).length}
                      </span>
                    </>
                  )}
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                  leftIcon={isSubmitting ? undefined : <Save className="w-4 h-4" />}
                  disabled={!selectedExamId}
                >
                  {isSubmitting ? 'Saving...' : 'Save Marks'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* History Modal */}
      <Modal isOpen={showHistoryModal} onClose={() => setShowHistoryModal(false)} size="xl">
        <ModalHeader>
          <ModalTitle>Marks History</ModalTitle>
          <ModalDescription>
            {classInfo?.name} - {subjectInfo?.name} ({subjectInfo?.code})
          </ModalDescription>
        </ModalHeader>
        <ModalContent className="max-h-96 overflow-y-auto">
          {historyLoading ? (
            <div className="p-8 text-center">
              <Spinner size="lg" className="mx-auto mb-4" />
              <p className="text-slate-500">Loading history...</p>
            </div>
          ) : historyRecords.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <Award className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No marks history</h3>
              <p className="text-slate-500">No marks records found for this class and subject.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Exam</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Obtained / Max</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Grade</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyRecords.map((record) => {
                  const percentage = calculatePercentage(record.marksObtained, record.maxMarks);
                  const grade = calculateGrade(percentage);
                  const isPass = percentage >= (record.exam?.passingMarks ? (record.exam.passingMarks / record.exam.maxMarks) * 100 : 40);

                  return (
                    <TableRow key={record.id} hover>
                      <TableCell className="font-medium">{record.exam?.name}</TableCell>
                      <TableCell>{record.exam?.date ? formatDate(record.exam.date) : '-'}</TableCell>
                      <TableCell className="font-medium">{record.student?.firstName} {record.student?.lastName}</TableCell>
                      <TableCell>{record.marksObtained} / {record.maxMarks}</TableCell>
                      <TableCell className="font-mono font-medium">{percentage.toFixed(1)}%</TableCell>
                      <TableCell><Badge className={getGradeColor(grade)}>{grade}</Badge></TableCell>
                      <TableCell><Badge variant={isPass ? 'success' : 'danger'} dot>{isPass ? 'Pass' : 'Fail'}</Badge></TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </ModalContent>
        <ModalFooter>
          <Button variant="secondary" onClick={() => setShowHistoryModal(false)}>
            Close
          </Button>
        </ModalFooter>
      </Modal>
    </div>
  );
};