import api, { authApi, adminApi, facultyApi, getAuthStorageValue, studentApi } from './api';
import type {
  Admin,
  ApiResponse,
  Attendance,
  AttendanceReport,
  Class,
  Course,
  CreateClassRequest,
  CreateSubjectRequest,
  EnterMarksRequest,
  Exam,
  Faculty,
  FacultyAssignment,
  LoginResponse,
  Marks,
  MarksReport,
  MarkAttendanceRequest,
  PaginatedResponse,
  QueryParams,
  RegisterFacultyRequest,
  RegisterStudentRequest,
  ResetPasswordRequest,
  Student,
  Subject,
  UserRole,
  Department,
  AcademicAssistantResponse,
} from '../types';

type Request<T> = Promise<{ data: ApiResponse<T> }>;
type Paginated<T> = ApiResponse<PaginatedResponse<T>>;
type AttendanceQuery = QueryParams & {
  subjectId?: string;
  classId?: string;
  studentId?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  dateFrom?: string;
  dateTo?: string;
  status?: string;
  facultyId?: string;
};
type MarksQuery = QueryParams & {
  studentId?: string;
  subjectId?: string;
  classId?: string;
  examType?: string;
  facultyId?: string;
  academicYear?: string;
  semester?: number;
  grade?: string;
  dateFrom?: string;
  dateTo?: string;
  examId?: string;
};

async function result<T>(request: Request<T>): Promise<ApiResponse<T>> {
  return (await request).data;
}

function normalizedParams<T extends QueryParams>(params?: T): T | undefined {
  if (!params) return undefined;
  const { filters, ...rest } = params;
  return { ...rest, ...filters } as T;
}

function pageOf<T>(items: T[], params?: QueryParams): PaginatedResponse<T> {
  const page = params?.page ?? 1;
  const limit = params?.limit ?? 10;
  const search = params?.search?.toLowerCase();
  const filtered = search
    ? items.filter(item => JSON.stringify(item).toLowerCase().includes(search))
    : items;
  const sortBy = params?.sortBy;
  const sorted = sortBy
    ? [...filtered].sort((left, right) => {
        const leftValue = String((left as Record<string, unknown>)[sortBy] ?? '');
        const rightValue = String((right as Record<string, unknown>)[sortBy] ?? '');
        const comparison = leftValue.localeCompare(rightValue, undefined, { numeric: true });
        return params.sortOrder === 'desc' ? -comparison : comparison;
      })
    : filtered;
  const start = (page - 1) * limit;
  return {
    data: sorted.slice(start, start + limit),
    total: filtered.length,
    page,
    limit,
    totalPages: Math.ceil(filtered.length / limit),
  };
}

function currentRole(): UserRole | null {
  try {
    const storedUser = getAuthStorageValue('user');
    return storedUser ? (JSON.parse(storedUser) as { role?: UserRole }).role ?? null : null;
  } catch {
    return null;
  }
}

function matchesFilters<T extends object>(item: T, filters?: QueryParams['filters']): boolean {
  return Object.entries(filters ?? {}).every(([key, value]) => {
    if (value === undefined || value === '') return true;
    const itemValue = item[key as keyof T];
    return itemValue === undefined || String(itemValue) === String(value);
  });
}

async function getFacultyClass(id: string): Promise<ApiResponse<Class>> {
  const response = await result(facultyApi.getMyClasses());
  if (!response.success || !response.data) {
    return { success: false, message: response.message || 'Could not load assigned classes' };
  }
  const classItem = response.data.find(item => item.id === id);
  return classItem
    ? { success: true, data: classItem }
    : { success: false, message: 'Class is not assigned to this faculty member' };
}

async function getFacultySubject(id: string): Promise<ApiResponse<Subject>> {
  const response = await result(facultyApi.getMySubjects());
  if (!response.success || !response.data) {
    return { success: false, message: response.message || 'Could not load assigned subjects' };
  }
  const subject = response.data.find(item => item.id === id);
  return subject
    ? { success: true, data: subject }
    : { success: false, message: 'Subject is not assigned to this faculty member' };
}

function attendanceRows(reports: AttendanceReport[]): Attendance[] {
  return reports.flatMap(report => report.records);
}

async function getStudentAttendance(params?: AttendanceQuery): Promise<ApiResponse<PaginatedResponse<Attendance>>> {
  const response = await result(studentApi.getMyAttendance({
    subjectId: params?.subjectId,
    startDate: params?.startDate ?? params?.dateFrom,
    endDate: params?.endDate ?? params?.dateTo,
  }));
  if (!response.success) return { success: false, message: response.message };
  if (!response.data) return { success: false, message: 'Attendance response did not include records' };
  const records = attendanceRows(response.data).filter(record =>
    (!params?.status || record.status === params.status) &&
    (!params?.date || record.date === params.date)
  );
  return { ...response, data: pageOf(records, params) };
}

async function getStudentMarks(params?: MarksQuery): Promise<ApiResponse<MarksReport[]>> {
  const query = normalizedParams(params);
  return result(studentApi.getMyMarks({
    subjectId: query?.subjectId,
    examType: query?.examType,
    classId: query?.classId,
  }));
}

async function getStudentExams(params?: QueryParams): Promise<ApiResponse<Exam[]>> {
  return result(fetchStudentExams(params));
}

function fetchStudentExams(params?: QueryParams): Request<Exam[]> {
  return api.get<ApiResponse<Exam[]>>('/student/exams', { params });
}

async function getFacultyAssignments(): Promise<ApiResponse<FacultyAssignment[]>> {
  const [classesResponse, subjectsResponse] = await Promise.all([
    result(adminApi.getClasses({ page: 1, limit: 500 })),
    result(adminApi.getSubjects({ page: 1, limit: 500 })),
  ]);
  if (!classesResponse.success || !classesResponse.data || !subjectsResponse.success || !subjectsResponse.data) {
    return { success: false, message: classesResponse.message || subjectsResponse.message || 'Could not load faculty assignments' };
  }

  const assignments = subjectsResponse.data.data.flatMap(subject => {
    if (!subject.facultyId || !subject.classId) return [];
    return [{
      id: `${subject.facultyId}:${subject.classId}:${subject.id}`,
      facultyId: subject.facultyId,
      classId: subject.classId,
      subjectId: subject.id,
      academicYear: subject.academicYear,
      semester: subject.semester,
      isClassTeacher: classesResponse.data!.data.some(cls => cls.id === subject.classId && cls.facultyId === subject.facultyId),
      createdAt: subject.createdAt,
      updatedAt: subject.updatedAt,
    }];
  });
  return { success: true, data: assignments };
}

export const campusApi = {
  async login(email: string, password: string): Promise<ApiResponse<LoginResponse>> {
    return result(authApi.login({ email, password }));
  },

  async getProfile(_userId?: string, _role?: string): Promise<ApiResponse<Admin | Faculty | Student>> {
    return result(authApi.getProfile());
  },

  async updateProfile(data: Partial<Admin | Faculty | Student>): Promise<ApiResponse<Admin | Faculty | Student>> {
    return result(authApi.updateProfile(data));
  },

  async getAdminStats() {
    return result(adminApi.getStats());
  },

  async getDepartments(): Promise<ApiResponse<Department[]>> {
    return result(adminApi.getDepartments());
  },

  async createDepartment(name: string): Promise<ApiResponse<Department>> {
    return result(adminApi.createDepartment(name));
  },

  async getCourses(): Promise<ApiResponse<Course[]>> {
    return result(adminApi.getCourses());
  },

  async createCourse(data: Pick<Course, 'name' | 'code' | 'departmentId' | 'durationYears' | 'semesterCount'>): Promise<ApiResponse<Course>> {
    return result(adminApi.createCourse(data));
  },

  async createCourseSubjects(courseId: string, semester: number, subjects: Array<Pick<Subject, 'name' | 'code' | 'credits'>>): Promise<ApiResponse<Subject[]>> {
    return result(adminApi.createCourseSubjects(courseId, semester, subjects));
  },

  async getStudents(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Student>>> {
    const query = normalizedParams(params);
    if (currentRole() === 'FACULTY') {
      const classes = await result(facultyApi.getMyClasses());
      if (!classes.success || !classes.data) return { success: false, message: classes.message || 'Could not load assigned classes' };
      const classId = (query as (QueryParams & { classId?: string }) | undefined)?.classId;
      const classIds = classId ? [classId] : classes.data.map(cls => cls.id);
      const students = await Promise.all(classIds.map(id => result(facultyApi.getClassStudents(id))));
      const unique = new Map<string, Student>();
      students.forEach(response => response.data?.forEach(student => unique.set(student.id, student)));
      const rows = [...unique.values()].filter(student =>
        !query?.search || JSON.stringify(student).toLowerCase().includes(String(query.search).toLowerCase())
      );
      return { success: true, data: pageOf(rows, params) };
    }
    return result(adminApi.getStudents(query));
  },

  async getStudent(id: string): Promise<ApiResponse<Student>> {
    return result(adminApi.getStudent(id));
  },

  async registerStudent(data: RegisterStudentRequest): Promise<ApiResponse<Student>> {
    return result(adminApi.registerStudent(data));
  },

  async updateStudent(id: string, data: Partial<RegisterStudentRequest>): Promise<ApiResponse<Student>> {
    return result(adminApi.updateStudent(id, data));
  },

  async deleteStudent(id: string): Promise<ApiResponse<void>> {
    return result(adminApi.deleteStudent(id));
  },

  async getFaculty(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Faculty>>> {
    return result(adminApi.getFaculty(normalizedParams(params)));
  },

  async getFacultyMember(id: string): Promise<ApiResponse<Faculty>> {
    return result(adminApi.getFacultyMember(id));
  },

  async registerFaculty(data: RegisterFacultyRequest): Promise<ApiResponse<Faculty>> {
    return result(adminApi.registerFaculty(data));
  },

  async updateFaculty(id: string, data: Partial<RegisterFacultyRequest>): Promise<ApiResponse<Faculty>> {
    return result(adminApi.updateFaculty(id, data));
  },

  async deleteFaculty(id: string): Promise<ApiResponse<void>> {
    return result(adminApi.deleteFaculty(id));
  },

  async getClasses(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Class>>> {
    if (currentRole() === 'FACULTY') {
      const response = await result(facultyApi.getMyClasses());
      if (!response.success || !response.data) {
        return { success: false, message: response.message || 'Could not load assigned classes' };
      }
      const filters = Object.fromEntries(
        Object.entries(params?.filters ?? {}).filter(([key]) =>
          ['department', 'semester', 'academicYear', 'batch', 'courseId'].includes(key)
        )
      );
      return { success: true, data: pageOf(response.data.filter(item => matchesFilters(item, filters)), params) };
    }
    return result(adminApi.getClasses(normalizedParams(params)));
  },

  async getClass(id: string): Promise<ApiResponse<Class>> {
    if (currentRole() === 'FACULTY') return getFacultyClass(id);
    return result(adminApi.getClass(id));
  },

  async getClassById(id: string): Promise<ApiResponse<Class>> {
    if (currentRole() === 'FACULTY') return getFacultyClass(id);
    return result(adminApi.getClass(id));
  },

  async createClass(data: CreateClassRequest): Promise<ApiResponse<Class>> {
    return result(adminApi.createClass(data));
  },

  async updateClass(id: string, data: Partial<CreateClassRequest>): Promise<ApiResponse<Class>> {
    return result(adminApi.updateClass(id, data));
  },

  async deleteClass(id: string): Promise<ApiResponse<void>> {
    return result(adminApi.deleteClass(id));
  },

  async getSubjects(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Subject>>> {
    if (currentRole() === 'FACULTY') {
      const response = await result(facultyApi.getMySubjects());
      if (!response.success || !response.data) {
        return { success: false, message: response.message || 'Could not load assigned subjects' };
      }
      return { success: true, data: pageOf(response.data.filter(item => matchesFilters(item, params?.filters)), params) };
    }
    return result(adminApi.getSubjects(normalizedParams(params)));
  },

  async getSubject(id: string): Promise<ApiResponse<Subject>> {
    if (currentRole() === 'FACULTY') return getFacultySubject(id);
    return result(adminApi.getSubject(id));
  },

  async getSubjectById(id: string): Promise<ApiResponse<Subject>> {
    if (currentRole() === 'FACULTY') return getFacultySubject(id);
    return result(adminApi.getSubject(id));
  },

  async createSubject(data: CreateSubjectRequest): Promise<ApiResponse<Subject>> {
    return result(adminApi.createSubject(data));
  },

  async updateSubject(id: string, data: Partial<CreateSubjectRequest>): Promise<ApiResponse<Subject>> {
    return result(adminApi.updateSubject(id, data));
  },

  async deleteSubject(id: string): Promise<ApiResponse<void>> {
    return result(adminApi.deleteSubject(id));
  },

  async assignFacultyToClass(facultyId: string, classId: string, subjectIds: string[], isClassTeacher = false): Promise<ApiResponse<void>> {
    return result(adminApi.assignFacultyToClass(facultyId, classId, subjectIds, isClassTeacher));
  },

  async removeFacultyFromClass(facultyId: string, classId: string): Promise<ApiResponse<void>> {
    return result(adminApi.removeFacultyFromClass(facultyId, classId));
  },

  async assignFaculty(data: Omit<FacultyAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<FacultyAssignment>> {
    const assigned = await result(adminApi.assignFacultyToClass(data.facultyId, data.classId, [data.subjectId], data.isClassTeacher));
    if (!assigned.success) return { success: false, message: assigned.message };
    const assignments = await getFacultyAssignments();
    return {
      success: assignments.success,
      message: assignments.message,
      data: assignments.data?.find(item => item.facultyId === data.facultyId && item.classId === data.classId && item.subjectId === data.subjectId),
    };
  },

  async getFacultyAssignments(): Promise<ApiResponse<FacultyAssignment[]>> {
    return getFacultyAssignments();
  },

  async deleteFacultyAssignment(id: string): Promise<ApiResponse<void>> {
    const [facultyId, classId, subjectId] = id.split(':');
    if (!facultyId || !classId || !subjectId) return { success: false, message: 'Invalid faculty assignment id' };
    return result(adminApi.removeFacultyFromClass(facultyId, classId, subjectId));
  },

  async getMarks(params?: MarksQuery): Promise<ApiResponse<PaginatedResponse<Marks>>> {
    const query = normalizedParams(params);
    return currentRole() === 'FACULTY'
      ? result(facultyApi.getMarks(query))
      : result(adminApi.getMarks(query));
  },

  async addMarks(data: EnterMarksRequest): Promise<ApiResponse<Marks[]>> {
    return currentRole() === 'FACULTY' ? result(facultyApi.enterMarks(data)) : result(adminApi.addMarks(data));
  },

  async enterMarks(data: EnterMarksRequest): Promise<ApiResponse<Marks[]>> {
    return result(facultyApi.enterMarks(data));
  },

  async updateMarks(
    id: string,
    data: Partial<EnterMarksRequest> & { obtainedMarks?: number; remarks?: string },
  ): Promise<ApiResponse<Marks>> {
    const payload: Partial<Pick<Marks, 'obtainedMarks' | 'maxMarks' | 'examType' | 'examDate' | 'remarks'>> = data.records?.[0]
      ? { obtainedMarks: data.records[0].obtainedMarks, remarks: data.records[0].remarks }
      : {
          examType: data.examType,
          maxMarks: data.maxMarks,
          obtainedMarks: data.obtainedMarks,
          examDate: data.examDate,
          remarks: data.remarks,
        };
    return currentRole() === 'FACULTY'
      ? result(facultyApi.updateMarks(id, payload))
      : result(adminApi.updateMarks(id, payload));
  },

  async publishMarks(ids: string[]): Promise<ApiResponse<void>> {
    return result(adminApi.publishMarks(ids));
  },

  async unpublishMarks(ids: string[]): Promise<ApiResponse<void>> {
    return result(adminApi.unpublishMarks(ids));
  },

  async deleteMarks(id: string): Promise<ApiResponse<void>> {
    return result(adminApi.deleteMarks(id));
  },

  async getMarksReport(params: {
    studentId?: string;
    classId?: string;
    subjectId?: string;
    examType?: string;
    academicYear?: string;
    semester?: number | string;
    isPublished?: boolean;
  }): Promise<ApiResponse<MarksReport[]>> {
    return result(adminApi.getMarksReport(params));
  },

  async getAttendanceReport(params: { studentId?: string; classId?: string; subjectId?: string; startDate?: string; endDate?: string }): Promise<ApiResponse<AttendanceReport[]>> {
    return result(adminApi.getAttendanceReport(params));
  },

  async exportAttendanceReport(params: { classId?: string; subjectId?: string; startDate?: string; endDate?: string; format?: 'csv' | 'pdf' }) {
    return adminApi.exportAttendanceReport(params);
  },

  async exportMarksReport(params: {
    classId?: string;
    subjectId?: string;
    examType?: string;
    academicYear?: string;
    semester?: number | string;
    isPublished?: boolean;
    format?: 'csv' | 'pdf';
  }) {
    return adminApi.exportMarksReport(params);
  },

  async exportMyMarks(params: {
    subjectId?: string;
    classId?: string;
    examType?: string;
    grade?: string;
    dateFrom?: string;
    dateTo?: string;
    format: 'csv' | 'pdf';
  }) {
    return facultyApi.exportMarks(params);
  },

  async getFacultyStats(_facultyId?: string) {
    return result(facultyApi.getStats());
  },

  async getMyFacultyStats(facultyId?: string) {
    return this.getFacultyStats(facultyId);
  },

  async getMyClasses(_facultyId?: string): Promise<ApiResponse<Class[]>> {
    return result(facultyApi.getMyClasses());
  },

  async getClassStudents(classId: string): Promise<ApiResponse<Student[]>> {
    return result(facultyApi.getClassStudents(classId));
  },

  async getMySubjects(_personId?: string): Promise<ApiResponse<Subject[]>> {
    return currentRole() === 'STUDENT'
      ? result(studentApi.getMySubjects())
      : result(facultyApi.getMySubjects());
  },

  async getAttendance(params?: AttendanceQuery): Promise<Paginated<Attendance>> {
    return result(facultyApi.getAttendance(normalizedParams(params)));
  },

  async markAttendance(data: MarkAttendanceRequest): Promise<ApiResponse<Attendance[]>> {
    return result(facultyApi.markAttendance(data));
  },

  async updateAttendance(id: string, data: Partial<MarkAttendanceRequest>): Promise<ApiResponse<Attendance>> {
    const record = data.records?.[0];
    const changes: Partial<Pick<Attendance, 'status' | 'remarks'>> = record
      ? { status: record.status, remarks: record.remarks }
      : {};
    return result(facultyApi.updateAttendance(id, changes));
  },

  async getAttendanceHistory(params?: AttendanceQuery): Promise<Paginated<Attendance>> {
    return result(facultyApi.getAttendanceHistory(normalizedParams(params)));
  },

  async getMyStats(_studentId?: string) {
    return result(studentApi.getStats());
  },

  async getStudentStats(studentId?: string) {
    return this.getMyStats(studentId);
  },

  async getMyAttendanceStats(_studentId?: string) {
    const response = await getStudentAttendance({ limit: 1000 });
    const records = response.data?.data ?? [];
    const present = records.filter(record => record.status === 'PRESENT').length;
    const absent = records.filter(record => record.status === 'ABSENT').length;
    const late = records.filter(record => record.status === 'LATE').length;
    const excused = records.filter(record => record.status === 'EXCUSED').length;
    return {
      success: response.success,
      message: response.message,
      data: {
        total: records.length,
        present,
        absent,
        late,
        excused,
        percentage: records.length ? Math.round(((present + late) / records.length) * 100) : 0,
      },
    };
  },

  async getStudentDashboardStats() {
    const [statsResponse, attendanceResponse, marksResponse, profileResponse] = await Promise.all([
      result(studentApi.getStats()),
      getStudentAttendance({ limit: 1000 }),
      getStudentMarks({ page: 1, limit: 1000 }),
      result(studentApi.getProfile()),
    ]);
    if (!statsResponse.success || !statsResponse.data || !attendanceResponse.success ||
      !attendanceResponse.data || !marksResponse.success || !marksResponse.data ||
      !profileResponse.success || !profileResponse.data) {
      return {
        success: false,
        message: statsResponse.message || attendanceResponse.message || marksResponse.message ||
          profileResponse.message || 'Could not load student dashboard statistics',
      };
    }

    const records = attendanceResponse.data.data;
    const present = records.filter(record => record.status === 'PRESENT').length;
    const late = records.filter(record => record.status === 'LATE').length;
    const marks = marksResponse.data;
    const averagePercentage = marks.length
      ? marks.reduce((sum, mark) => sum + mark.percentage, 0) / marks.length
      : 0;
    return {
      success: true,
      data: {
        overallAttendance: records.length ? ((present + late) / records.length) * 100 : 0,
        totalClasses: records.length,
        presentCount: present,
        absentCount: records.filter(record => record.status === 'ABSENT').length,
        lateCount: late,
        averagePercentage: Math.round(averagePercentage),
        currentSemester: profileResponse.data.semester,
        upcomingExams: statsResponse.data.upcomingExams,
      },
    };
  },

  async getMyMarksStats(_studentId?: string) {
    const response = await getStudentMarks({ page: 1, limit: 1000 });
    const marks = response.data ?? [];
    const average = marks.length
      ? marks.reduce((sum, mark) => sum + mark.percentage, 0) / marks.length
      : 0;
    const passed = marks.filter(mark => mark.percentage >= 40).length;
    return {
      success: response.success,
      message: response.message,
      data: {
        totalExams: marks.length,
        averagePercentage: Math.round(average),
        passedExams: passed,
        failedExams: marks.length - passed,
        currentGPA: null,
      },
    };
  },

  async getMyProfile(_studentId?: string): Promise<ApiResponse<Student>> {
    return result(studentApi.getProfile());
  },

  async getMyClass(_studentId?: string): Promise<ApiResponse<Class>> {
    return result(studentApi.getMyClass());
  },

  async getMyFaculty(_studentId?: string): Promise<ApiResponse<Faculty[]>> {
    return result(studentApi.getMyFaculty());
  },

  async getMyAttendance(studentOrParams?: string | AttendanceQuery, params?: AttendanceQuery) {
    if (currentRole() === 'FACULTY') {
      const query = typeof studentOrParams === 'string' ? params : studentOrParams;
      const response = await result(facultyApi.getAttendance(normalizedParams(query)));
      return response;
    }
    const query = typeof studentOrParams === 'string' ? params : studentOrParams;
    return getStudentAttendance(query);
  },

  async getSubjectAttendance(_studentId: string, subjectId?: string): Promise<ApiResponse<AttendanceReport>> {
    return result(studentApi.getSubjectAttendance(subjectId ?? _studentId));
  },

  async getMyMarks(params?: MarksQuery): Promise<ApiResponse<PaginatedResponse<Marks>>> {
    return result(facultyApi.getMarks(normalizedParams(params)));
  },

  async getMyStudentMarks(
    studentOrParams?: string | MarksQuery,
    params?: MarksQuery,
  ): Promise<ApiResponse<MarksReport[]> & { total: number; totalPages: number }> {
    const query = typeof studentOrParams === 'string' ? params : studentOrParams;
    const response = await getStudentMarks(query);
    if (!response.success || !response.data) {
      return { ...response, total: 0, totalPages: 0 };
    }

    const normalized = normalizedParams(query);
    const filtered = response.data.filter(mark =>
      (!normalized?.grade || mark.grade === normalized.grade) &&
      (!normalized?.dateFrom || (mark.examDate ?? '') >= normalized.dateFrom) &&
      (!normalized?.dateTo || (mark.examDate ?? '') <= normalized.dateTo)
    );
    const page = pageOf(filtered, query);
    return {
      ...response,
      data: page.data,
      total: page.total,
      totalPages: page.totalPages,
    };
  },

  async getSubjectMarks(subjectId: string): Promise<ApiResponse<MarksReport[]>> {
    return result(studentApi.getSubjectMarks(subjectId));
  },

  async getMyExams(_studentId?: string, params?: QueryParams): Promise<ApiResponse<Exam[]>> {
    return getStudentExams(params);
  },

  async getMyClassmates(): Promise<ApiResponse<Student[]>> {
    return result(api.get<ApiResponse<Student[]>>('/student/classmates'));
  },

  async forgotPassword(data: { email: string }): Promise<ApiResponse<void>> {
    return result(authApi.forgotPassword(data));
  },

  async resetPassword(data: ResetPasswordRequest): Promise<ApiResponse<void>> {
    return result(authApi.resetPassword(data));
  },

  async getAcademicHistory(_studentId?: string): Promise<ApiResponse<{ attendance: AttendanceReport[]; marks: MarksReport[] }>> {
    return result(studentApi.getAcademicHistory());
  },

  async askAcademicAssistant(question: string): Promise<ApiResponse<AcademicAssistantResponse>> {
    return result(studentApi.askAcademicAssistant(question));
  },
};

export default campusApi;
