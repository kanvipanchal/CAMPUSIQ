import axios from 'axios';
import type {
  AxiosError,
  AxiosRequestConfig,
  InternalAxiosRequestConfig,
  AxiosInstance,
} from 'axios';
import type {
  ApiResponse,
  PaginatedResponse,
  LoginCredentials,
  LoginResponse,
  Admin,
  Faculty,
  Student,
  Class,
  Subject,
  Attendance,
  Marks,
  RegisterStudentRequest,
  RegisterFacultyRequest,
  CreateClassRequest,
  CreateSubjectRequest,
  MarkAttendanceRequest,
  EnterMarksRequest,
  ForgotPasswordRequest,
  ResetPasswordRequest,
  Exam,
  QueryParams,
  AttendanceReport,
  MarksReport,
} from '../types';

// Create axios instance
const api: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api',
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('accessToken');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for token refresh and error handling
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean };

    // Handle 401 Unauthorized
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (refreshToken) {
          const response = await axios.post<{ accessToken: string; refreshToken: string }>(
            `${import.meta.env.VITE_API_BASE_URL || '/api'}/auth/refresh`,
            { refreshToken }
          );

          localStorage.setItem('accessToken', response.data.accessToken);
          localStorage.setItem('refreshToken', response.data.refreshToken);

          // Retry original request
          if (originalRequest.headers) {
            originalRequest.headers.Authorization = `Bearer ${response.data.accessToken}`;
          }
          return api(originalRequest);
        }
      } catch (refreshError) {
        // Refresh failed, logout user
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        localStorage.removeItem('user');
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    }

    // Handle other errors
    const message = (error.response?.data as { message?: string })?.message || error.message || 'An error occurred';
    return Promise.reject(new Error(message));
  }
);

// Auth API
export const authApi = {
  login: (credentials: LoginCredentials) =>
    api.post<ApiResponse<LoginResponse>>('/auth/login', credentials),

  logout: () =>
    api.post<ApiResponse<void>>('/auth/logout'),

  forgotPassword: (data: ForgotPasswordRequest) =>
    api.post<ApiResponse<void>>('/auth/forgot-password', data),

  resetPassword: (data: ResetPasswordRequest) =>
    api.post<ApiResponse<void>>('/auth/reset-password', data),

  changePassword: (currentPassword: string, newPassword: string) =>
    api.post<ApiResponse<void>>('/auth/change-password', { currentPassword, newPassword }),

  getProfile: () =>
    api.get<ApiResponse<Admin | Faculty | Student>>('/auth/profile'),

  updateProfile: (data: Partial<Admin | Faculty | Student>) =>
    api.put<ApiResponse<Admin | Faculty | Student>>('/auth/profile', data),
};

// Admin API
export const adminApi = {
  // Dashboard
  getStats: () =>
    api.get<ApiResponse<{ totalStudents: number; totalFaculty: number; totalClasses: number; totalSubjects: number }>>('/admin/stats'),

  // Students
  getStudents: (params?: QueryParams) =>
    api.get<ApiResponse<PaginatedResponse<Student>>>('/admin/students', { params }),

  getStudent: (id: string) =>
    api.get<ApiResponse<Student>>(`/admin/students/${id}`),

  registerStudent: (data: RegisterStudentRequest) =>
    api.post<ApiResponse<Student>>('/admin/students', data),

  updateStudent: (id: string, data: Partial<RegisterStudentRequest>) =>
    api.put<ApiResponse<Student>>(`/admin/students/${id}`, data),

  deleteStudent: (id: string) =>
    api.delete<ApiResponse<void>>(`/admin/students/${id}`),

  // Faculty
  getFaculty: (params?: QueryParams) =>
    api.get<ApiResponse<PaginatedResponse<Faculty>>>('/admin/faculty', { params }),

  getFacultyMember: (id: string) =>
    api.get<ApiResponse<Faculty>>(`/admin/faculty/${id}`),

  registerFaculty: (data: RegisterFacultyRequest) =>
    api.post<ApiResponse<Faculty>>('/admin/faculty', data),

  updateFaculty: (id: string, data: Partial<RegisterFacultyRequest>) =>
    api.put<ApiResponse<Faculty>>(`/admin/faculty/${id}`, data),

  deleteFaculty: (id: string) =>
    api.delete<ApiResponse<void>>(`/admin/faculty/${id}`),

  // Classes
  getClasses: (params?: QueryParams) =>
    api.get<ApiResponse<PaginatedResponse<Class>>>('/admin/classes', { params }),

  getClass: (id: string) =>
    api.get<ApiResponse<Class>>(`/admin/classes/${id}`),

  createClass: (data: CreateClassRequest) =>
    api.post<ApiResponse<Class>>('/admin/classes', data),

  updateClass: (id: string, data: Partial<CreateClassRequest>) =>
    api.put<ApiResponse<Class>>(`/admin/classes/${id}`, data),

  deleteClass: (id: string) =>
    api.delete<ApiResponse<void>>(`/admin/classes/${id}`),

  // Subjects
  getSubjects: (params?: QueryParams) =>
    api.get<ApiResponse<PaginatedResponse<Subject>>>('/admin/subjects', { params }),

  getSubject: (id: string) =>
    api.get<ApiResponse<Subject>>(`/admin/subjects/${id}`),

  createSubject: (data: CreateSubjectRequest) =>
    api.post<ApiResponse<Subject>>('/admin/subjects', data),

  updateSubject: (id: string, data: Partial<CreateSubjectRequest>) =>
    api.put<ApiResponse<Subject>>(`/admin/subjects/${id}`, data),

  deleteSubject: (id: string) =>
    api.delete<ApiResponse<void>>(`/admin/subjects/${id}`),

  // Assignments
  assignFacultyToClass: (facultyId: string, classId: string, subjectIds: string[]) =>
    api.post<ApiResponse<void>>(`/admin/faculty/${facultyId}/assign-class`, { classId, subjectIds }),

  removeFacultyFromClass: (facultyId: string, classId: string, subjectId?: string) =>
    api.delete<ApiResponse<void>>(`/admin/faculty/${facultyId}/assign-class/${classId}${subjectId ? `/${subjectId}` : ''}`),

  // Marks
  getMarks: (params?: QueryParams & { studentId?: string; subjectId?: string; classId?: string; examType?: string }) =>
    api.get<ApiResponse<PaginatedResponse<Marks>>>('/admin/marks', { params }),

  addMarks: (data: EnterMarksRequest) =>
    api.post<ApiResponse<Marks[]>>('/admin/marks', data),

  updateMarks: (id: string, data: Partial<Pick<Marks, 'obtainedMarks' | 'maxMarks' | 'examType' | 'examDate' | 'remarks'>>) =>
    api.put<ApiResponse<Marks>>(`/admin/marks/${id}`, data),

  publishMarks: (ids: string[]) =>
    api.post<ApiResponse<void>>('/admin/marks/publish', { ids }),

  unpublishMarks: (ids: string[]) =>
    api.post<ApiResponse<void>>('/admin/marks/unpublish', { ids }),

  deleteMarks: (id: string) =>
    api.delete<ApiResponse<void>>(`/admin/marks/${id}`),

  // Reports
  getAttendanceReport: (params: { studentId?: string; classId?: string; subjectId?: string; startDate?: string; endDate?: string }) =>
    api.get<ApiResponse<AttendanceReport[]>>('/admin/reports/attendance', { params }),

  getMarksReport: (params: { studentId?: string; classId?: string; subjectId?: string; examType?: string }) =>
    api.get<ApiResponse<MarksReport[]>>('/admin/reports/marks', { params }),

  exportAttendanceReport: (params: { classId?: string; subjectId?: string; startDate?: string; endDate?: string; format?: 'csv' | 'pdf' }) =>
    api.get('/admin/reports/attendance/export', { params, responseType: 'blob' }),

  exportMarksReport: (params: { classId?: string; subjectId?: string; examType?: string; format?: 'csv' | 'pdf' }) =>
    api.get('/admin/reports/marks/export', { params, responseType: 'blob' }),

  getExams: (params?: QueryParams) =>
    api.get<ApiResponse<PaginatedResponse<Exam>>>('/admin/exams', { params }),

  createExam: (data: Omit<Exam, 'id' | 'subject' | 'createdAt' | 'updatedAt'>) =>
    api.post<ApiResponse<Exam>>('/admin/exams', data),
};

// Faculty API
export const facultyApi = {
  // Dashboard
  getStats: () =>
    api.get<ApiResponse<{ myClasses: number; mySubjects: number; totalStudents: number; pendingAttendance: number; pendingMarks: number }>>('/faculty/stats'),

  // Classes
  getMyClasses: () =>
    api.get<ApiResponse<Class[]>>('/faculty/classes'),

  getClassStudents: (classId: string) =>
    api.get<ApiResponse<Student[]>>(`/faculty/classes/${classId}/students`),

  // Subjects
  getMySubjects: () =>
    api.get<ApiResponse<Subject[]>>('/faculty/subjects'),

  // Attendance
  getAttendance: (params?: { subjectId?: string; classId?: string; date?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Attendance>>>('/faculty/attendance', { params }),

  markAttendance: (data: MarkAttendanceRequest) =>
    api.post<ApiResponse<Attendance[]>>('/faculty/attendance', data),

  updateAttendance: (id: string, data: Partial<Pick<Attendance, 'status' | 'remarks'>>) =>
    api.put<ApiResponse<Attendance>>(`/faculty/attendance/${id}`, data),

  getAttendanceHistory: (params?: { subjectId?: string; classId?: string; studentId?: string; startDate?: string; endDate?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Attendance>>>('/faculty/attendance/history', { params }),

  // Marks
  getMarks: (params?: { subjectId?: string; classId?: string; examType?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Marks>>>('/faculty/marks', { params }),

  enterMarks: (data: EnterMarksRequest) =>
    api.post<ApiResponse<Marks[]>>('/faculty/marks', data),

  updateMarks: (id: string, data: Partial<Pick<Marks, 'obtainedMarks' | 'maxMarks' | 'examType' | 'examDate' | 'remarks'>>) =>
    api.put<ApiResponse<Marks>>(`/faculty/marks/${id}`, data),

  getMarksHistory: (params?: { subjectId?: string; classId?: string; examType?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<PaginatedResponse<Marks>>>('/faculty/marks/history', { params }),
};

// Student API
export const studentApi = {
  // Dashboard
  getStats: () =>
    api.get<ApiResponse<{ overallAttendance: number; totalSubjects: number; pendingMarks: number; upcomingExams: number }>>('/student/stats'),

  // Profile
  getProfile: () =>
    api.get<ApiResponse<Student>>('/student/profile'),

  // Classes & Subjects
  getMyClass: () =>
    api.get<ApiResponse<Class>>('/student/class'),

  getMySubjects: () =>
    api.get<ApiResponse<Subject[]>>('/student/subjects'),

  getMyFaculty: () =>
    api.get<ApiResponse<Faculty[]>>('/student/faculty'),

  // Attendance
  getMyAttendance: (params?: { subjectId?: string; startDate?: string; endDate?: string }) =>
    api.get<ApiResponse<AttendanceReport[]>>('/student/attendance', { params }),

  getSubjectAttendance: (subjectId: string) =>
    api.get<ApiResponse<AttendanceReport>>(`/student/attendance/${subjectId}`),

  // Marks
  getMyMarks: (params?: { subjectId?: string; examType?: string; classId?: string }) =>
    api.get<ApiResponse<MarksReport[]>>('/student/marks', { params }),

  getSubjectMarks: (subjectId: string) =>
    api.get<ApiResponse<MarksReport[]>>(`/student/marks/${subjectId}`),

  getMyExams: (params?: QueryParams) =>
    api.get<ApiResponse<Exam[]>>('/student/exams', { params }),

  getMyClassmates: () =>
    api.get<ApiResponse<Student[]>>('/student/classmates'),

  // Academic History
  getAcademicHistory: () =>
    api.get<ApiResponse<{ attendance: AttendanceReport[]; marks: MarksReport[] }>>('/student/academic-history'),
};

// Utility functions
export const setAuthTokens = (accessToken: string, refreshToken?: string) => {
  localStorage.setItem('accessToken', accessToken);
  if (refreshToken) {
    localStorage.setItem('refreshToken', refreshToken);
  }
};

export const clearAuthTokens = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('user');
};

export const getAccessToken = (): string | null => {
  return localStorage.getItem('accessToken');
};

export const isAuthenticated = (): boolean => {
  return !!localStorage.getItem('accessToken');
};

export default api;