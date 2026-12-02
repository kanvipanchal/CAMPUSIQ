import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { campusApi } from '../../services/campusApi';
import { useToast } from '../../components/ui/Toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Badge } from '../../components/ui/Badge';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '../../components/ui/Table';
import { Modal, ModalHeader, ModalTitle, ModalDescription, ModalContent, ModalFooter } from '../../components/ui/Modal';
import { Spinner } from '../../components/ui/Spinner';
import { Calendar, Save, Check, X, ArrowLeft, Filter, Clock, UserCheck, AlertTriangle } from 'lucide-react';
import { formatDate, formatRelativeTime } from '../../utils';
import type { Student, Attendance, Class, Subject } from '../../types';

export const MarkAttendancePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { success, error } = useToast();

  const classId = searchParams.get('classId') || '';
  const subjectId = searchParams.get('subjectId') || '';

  const [students, setStudents] = useState<Student[]>([]);
  const [classInfo, setClassInfo] = useState<Class | null>(null);
  const [subjectInfo, setSubjectInfo] = useState<Subject | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyRecords, setHistoryRecords] = useState<Attendance[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  const fetchData = useCallback(async () => {
    if (!classId || !subjectId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const [studentsRes, classRes, subjectRes, historyRes] = await Promise.all([
        campusApi.getStudents({ filters: { classId }, limit: 1000 }),
        campusApi.getClassById(classId),
        campusApi.getSubjectById(subjectId),
        campusApi.getAttendance({ filters: { classId, subjectId }, limit: 1000, facultyId: 'current-faculty-id' }),
      ]);

      if (studentsRes.success && studentsRes.data) {
        setStudents(studentsRes.data.data);
        // Initialize attendance records with default PRESENT
        const initialRecords: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
        studentsRes.data.data.forEach(student => {
          initialRecords[student.id] = 'PRESENT';
        });
        setAttendanceRecords(initialRecords);
      }

      if (classRes.success && classRes.data) {
        setClassInfo(classRes.data);
      }

      if (subjectRes.success && subjectRes.data) {
        setSubjectInfo(subjectRes.data);
      }

      if (historyRes.success && historyRes.data) {
        setHistoryRecords(historyRes.data.data);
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

  // Load existing attendance for selected date
  useEffect(() => {
    if (!classId || !subjectId) return;

    const loadExistingAttendance = async () => {
      try {
        const response = await campusApi.getAttendance({
          filters: { classId, subjectId, date: selectedDate },
          limit: 1000,
        });

        if (response.success && response.data && response.data.data.length > 0) {
          const existingRecords: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
          const existingRemarks: Record<string, string> = {};
          response.data.data.forEach(record => {
            existingRecords[record.studentId] = record.status;
            if (record.remarks) existingRemarks[record.studentId] = record.remarks;
          });
          setAttendanceRecords(prev => ({ ...prev, ...existingRecords }));
          setRemarks(existingRemarks);
        } else {
          // Reset to default PRESENT
          const defaultRecords: Record<string, 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'> = {};
          students.forEach(student => {
            defaultRecords[student.id] = 'PRESENT';
          });
          setAttendanceRecords(defaultRecords);
          setRemarks({});
        }
      } catch (err) {
        console.error('Failed to load existing attendance:', err);
      }
    };

    loadExistingAttendance();
  }, [selectedDate, classId, subjectId, students]);

  const fetchHistory = async () => {
    if (!classId || !subjectId) return;
    try {
      const response = await campusApi.getAttendance({ filters: { classId, subjectId }, limit: 1000, facultyId: 'current-faculty-id' });
      if (response.success && response.data) {
        setHistoryRecords(response.data.data);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to load history');
    }
  };

  const handleAttendanceChange = (studentId: string, status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED') => {
    setAttendanceRecords(prev => ({ ...prev, [studentId]: status }));
  };

  const handleRemarkChange = (studentId: string, value: string) => {
    setRemarks(prev => ({ ...prev, [studentId]: value }));
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const records = students.map(student => ({
        studentId: student.id,
        status: attendanceRecords[student.id] || 'PRESENT',
        remarks: remarks[student.id] || '',
      }));

      const response = await campusApi.markAttendance({
        subjectId,
        classId,
        date: selectedDate,
        records,
      });

      if (response.success) {
        success('Success', 'Attendance marked successfully!');
        // Refresh history
        const historyRes = await campusApi.getAttendance({ filters: { classId, subjectId }, limit: 1000 });
        if (historyRes.success && historyRes.data) {
          setHistoryRecords(historyRes.data.data);
        }
      } else {
        error('Error', response.message || 'Failed to mark attendance');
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
      const response = await campusApi.getAttendance({ filters: { classId, subjectId }, limit: 1000, facultyId: 'current-faculty-id' });
      if (response.success && response.data) {
        setHistoryRecords(response.data.data);
        setShowHistoryModal(true);
      }
    } catch (err) {
      error('Error', err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setHistoryLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PRESENT': return 'success';
      case 'ABSENT': return 'danger';
      case 'LATE': return 'warning';
      case 'EXCUSED': return 'info';
      default: return 'secondary';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'PRESENT': return 'Present';
      case 'ABSENT': return 'Absent';
      case 'LATE': return 'Late';
      case 'EXCUSED': return 'Excused';
      default: return status;
    }
  };

  const presentCount = students.filter(s => attendanceRecords[s.id] === 'PRESENT').length;
  const absentCount = students.filter(s => attendanceRecords[s.id] === 'ABSENT').length;
  const lateCount = students.filter(s => attendanceRecords[s.id] === 'LATE').length;
  const excusedCount = students.filter(s => attendanceRecords[s.id] === 'EXCUSED').length;

  const goBack = () => {
    navigate(-1);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Mark Attendance</h1>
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
            <h1 className="text-2xl font-bold text-slate-900">Mark Attendance</h1>
            <p className="text-slate-500 mt-1">Please select a class and subject</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-12 text-center">
            <AlertTriangle className="w-16 h-16 mx-auto text-amber-400 mb-4" />
            <h3 className="text-lg font-medium text-slate-900 mb-1">No class or subject selected</h3>
            <p className="text-slate-500">Please navigate from My Classes or My Subjects to mark attendance.</p>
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
            <h1 className="text-2xl font-bold text-slate-900">Mark Attendance</h1>
            <div className="flex items-center gap-2 mt-1 text-sm text-slate-500">
              <Badge variant="secondary">{classInfo?.name} ({classInfo?.code})</Badge>
              <span>•</span>
              <Badge variant="info">{subjectInfo?.name} ({subjectInfo?.code})</Badge>
            </div>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleViewHistory} leftIcon={<Clock className="w-4 h-4" />}>
            View History
          </Button>
        </div>
      </div>

      {/* Date Selector & Summary */}
      <Card>
        <CardContent className="p-6">
          <div className="flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between">
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                <Calendar className="w-4 h-4 text-slate-400" />
                Date:
              </label>
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="w-48"
              />
            </div>

            <div className="flex flex-wrap gap-4">
              <div className="flex items-center gap-2 p-3 bg-green-50 rounded-lg border border-green-100">
                <UserCheck className="w-5 h-5 text-green-600" />
                <div>
                  <p className="text-2xl font-bold text-green-600">{presentCount}</p>
                  <p className="text-xs text-green-700">Present</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-red-50 rounded-lg border border-red-100">
                <X className="w-5 h-5 text-red-600" />
                <div>
                  <p className="text-2xl font-bold text-red-600">{absentCount}</p>
                  <p className="text-xs text-red-700">Absent</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-amber-50 rounded-lg border border-amber-100">
                <Clock className="w-5 h-5 text-amber-600" />
                <div>
                  <p className="text-2xl font-bold text-amber-600">{lateCount}</p>
                  <p className="text-xs text-amber-700">Late</p>
                </div>
              </div>
              <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg border border-blue-100">
                <AlertTriangle className="w-5 h-5 text-blue-600" />
                <div>
                  <p className="text-2xl font-bold text-blue-600">{excusedCount}</p>
                  <p className="text-xs text-blue-700">Excused</p>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Attendance Table */}
      <Card>
        <CardContent className="p-0">
          {students.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-16 h-16 mx-auto mb-4 bg-slate-100 rounded-full flex items-center justify-center">
                <UserCheck className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No students enrolled</h3>
              <p className="text-slate-500">There are no students enrolled in this class yet.</p>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Roll No.</TableHead>
                    <TableHead className="w-48">Status</TableHead>
                    <TableHead>Remarks</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {students.map((student) => (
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
                        <div className="flex gap-1">
                          {(['PRESENT', 'ABSENT', 'LATE', 'EXCUSED'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => handleAttendanceChange(student.id, status)}
                              className={`flex-1 px-2 py-1.5 text-xs font-medium rounded transition-all ${
                                attendanceRecords[student.id] === status
                                  ? `bg-${getStatusColor(status)}-100 text-${getStatusColor(status)}-700 border border-${getStatusColor(status)}-300`
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                              }`}
                            >
                              {status.charAt(0)}
                            </button>
                          ))}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Input
                          type="text"
                          value={remarks[student.id] || ''}
                          onChange={(e) => handleRemarkChange(student.id, e.target.value)}
                          placeholder="Optional remarks"
                          className="w-full"
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {/* Submit Bar */}
              <div className="px-6 py-4 border-t bg-slate-50 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  Total: <span className="font-medium">{students.length}</span> students
                </div>
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSubmit}
                  isLoading={isSubmitting}
                  leftIcon={isSubmitting ? undefined : <Save className="w-4 h-4" />}
                >
                  {isSubmitting ? 'Saving...' : 'Save Attendance'}
                </Button>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* History Modal */}
      <Modal isOpen={showHistoryModal} onClose={() => setShowHistoryModal(false)} size="xl">
        <ModalHeader>
          <ModalTitle>Attendance History</ModalTitle>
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
                <Clock className="w-8 h-8 text-slate-400" />
              </div>
              <h3 className="text-lg font-medium text-slate-900 mb-1">No attendance history</h3>
              <p className="text-slate-500">No attendance records found for this class and subject.</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Remarks</TableHead>
                  <TableHead>Marked By</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {historyRecords.map((record) => (
                  <TableRow key={record.id} hover>
                    <TableCell>{formatDate(record.date)}</TableCell>
                    <TableCell className="font-medium">{record.student?.firstName} {record.student?.lastName}</TableCell>
                    <TableCell>
                      <Badge variant={getStatusColor(record.status)}>{getStatusLabel(record.status)}</Badge>
                    </TableCell>
                    <TableCell>{record.remarks || '-'}</TableCell>
                    <TableCell className="text-sm text-slate-500">{record.markedByUser?.firstName} {record.markedByUser?.lastName}</TableCell>
                  </TableRow>
                ))}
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