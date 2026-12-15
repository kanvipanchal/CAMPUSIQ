export interface FacultyAssignment {
  id: string;
  facultyId: string;
  classId: string;
  subjectId: string;
  academicYear: string;
  semester: number;
  isClassTeacher: boolean;
  createdAt: string;
  updatedAt: string;
}

// User roles
export type UserRole = 'ADMIN' | 'FACULTY' | 'STUDENT';

// Base user interface
export interface BaseUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  profileImage?: string;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

// Admin user
export interface Admin extends BaseUser {
  role: 'ADMIN';
  employeeId: string;
  department?: string;
}

// Faculty user
export interface Faculty extends BaseUser {
  role: 'FACULTY';
  employeeId: string;
  department: string;
  designation: string;
  qualification?: string;
  experience?: number;
  subjects?: Subject[];
  classes?: Class[];
  joiningDate?: string;
  specialization?: string;
  dateOfJoining?: string;
}

// Student user
export interface Student extends BaseUser {
  role: 'STUDENT';
  studentId: string;
  classId: string;
  class?: Class;
  department: string;
  semester: number;
  academicYear: string;
  batch: string;
  rollNumber: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  emergencyPhone?: string;
}

// Class/Section
export interface Class {
  id: string;
  name: string;
  code: string;
  department: string;
  courseId?: string;
  courseName?: string;
  semester: number;
  academicYear: string;
  batch: string;
  facultyId?: string;
  faculty?: Faculty;
  students?: Student[];
  subjects?: Subject[];
  createdAt: string;
  updatedAt: string;
}

export interface Department {
  id: string;
  name: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  departmentId: string;
  department: string;
  durationYears: number;
  semesterCount: number;
}

// Subject
export interface Subject {
  id: string;
  name: string;
  code: string;
  credits: number;
  classId: string;
  class?: Class;
  facultyId?: string;
  faculty?: Faculty;
  semester: number;
  academicYear: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ExamType = 'MIDTERM' | 'FINAL' | 'QUIZ' | 'ASSIGNMENT' | 'PROJECT' | 'PRACTICAL' | 'VIVA';

// Exam
export interface Exam {
  id: string;
  name: string;
  type: ExamType;
  subjectId: string;
  subject?: Subject;
  date: string;
  maxMarks: number;
  passingMarks: number;
  duration?: number; // in minutes
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

// Attendance
export interface Attendance {
  id: string;
  studentId: string;
  student?: Student;
  subjectId: string;
  subject?: Subject;
  classId: string;
  class?: Class;
  date: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  markedBy: string;
  markedByUser?: Faculty;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

// Marks
export interface Marks {
  id: string;
  studentId: string;
  student?: Student;
  subjectId: string;
  subject?: Subject;
  classId: string;
  class?: Class;
  examType: ExamType;
  maxMarks: number;
  obtainedMarks: number;
  examDate?: string;
  academicYear?: string;
  semester?: number;
  grade?: string;
  isPublished: boolean;
  publishedAt?: string;
  publishedBy?: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AcademicAssistantSummary {
  totalAttendanceSessions: number;
  attendedSessions: number;
  attendancePercentage: number;
  attendanceBySubject: Array<{
    subjectName: string;
    totalSessions: number;
    attendedSessions: number;
    percentage: number;
  }>;
  publishedAssessmentCount: number;
  averageMarksPercentage: number;
  subjectPerformance: Array<{
    subjectName: string;
    publishedAssessments: number;
    averagePercentage: number;
    assessments: Array<{
      examType: string;
      obtainedMarks: number;
      maximumMarks: number;
      percentage: number;
      grade: string;
    }>;
  }>;
  lowMarkSubjects: string[];
}

export interface AcademicAssistantResponse {
  summary: AcademicAssistantSummary;
  answer: string | null;
  aiAvailable: boolean;
}

// Authentication
export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: Admin | Faculty | Student;
  token: string;
  refreshToken?: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  password: string;
  confirmPassword: string;
}

// API Response
export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// Query params
export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  filters?: Record<string, string | number | boolean | undefined>;
}

// Dashboard stats
export interface AdminStats {
  totalStudents: number;
  totalFaculty: number;
  totalClasses: number;
  totalSubjects: number;
  recentActivity: Activity[];
}

export interface FacultyStats {
  myClasses: number;
  mySubjects: number;
  totalStudents: number;
  pendingAttendance: number;
  pendingMarks: number;
  recentActivity: Activity[];
}

export interface StudentStats {
  overallAttendance: number;
  totalSubjects: number;
  pendingMarks: number;
  upcomingExams: number;
  recentActivity: Activity[];
}

export interface Activity {
  id: string;
  type: 'ATTENDANCE' | 'MARKS' | 'REGISTRATION' | 'ANNOUNCEMENT';
  title: string;
  description: string;
  timestamp: string;
  userId?: string;
  userName?: string;
}

// Form types
export interface RegisterStudentRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  studentId: string;
  classId: string;
  department: string;
  semester: number;
  academicYear: string;
  batch: string;
  rollNumber: string;
  parentName?: string;
  parentPhone?: string;
  parentEmail?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  isActive?: boolean;
}

export interface RegisterFacultyRequest {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  dateOfBirth?: string;
  gender?: 'MALE' | 'FEMALE' | 'OTHER';
  employeeId: string;
  department: string;
  designation: string;
  qualification?: string;
  experience?: number;
  dateOfJoining?: string;
  salary?: number;
  panNumber?: string;
  aadharNumber?: string;
  bankAccountNumber?: string;
  ifscCode?: string;
  bloodGroup?: string;
  emergencyContact?: string;
  classIds?: string[];
  subjectIds?: string[];
  isActive?: boolean;
}

export interface CreateClassRequest {
  name: string;
  code: string;
  department: string;
  semester: number;
  academicYear: string;
  batch: string;
  facultyId?: string;
}

export interface CreateSubjectRequest {
  name: string;
  code: string;
  credits: number;
  classId: string;
  facultyId?: string;
  semester: number;
  academicYear: string;
}

export interface MarkAttendanceRequest {
  subjectId: string;
  classId: string;
  date: string;
  records: AttendanceRecord[];
}

export interface AttendanceRecord {
  studentId: string;
  status: 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
  remarks?: string;
}

export interface EnterMarksRequest {
  subjectId: string;
  classId: string;
  examType: ExamType;
  maxMarks: number;
  examDate?: string;
  academicYear?: string;
  semester?: number;
  records: MarksRecord[];
}

export interface MarksRecord {
  studentId: string;
  obtainedMarks: number;
  remarks?: string;
}

// Report types
export interface AttendanceReport {
  studentId: string;
  student?: Student;
  subjectId: string;
  subject?: Subject;
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  records: Attendance[];
}

export interface MarksReport {
  id: string;
  studentId: string;
  student?: Student;
  subjectId: string;
  subject?: Subject;
  class?: Class;
  examType: string;
  exam?: {
    id: string;
    name: string;
    type: string;
    date?: string;
    maxMarks: number;
    passingMarks?: number;
  };
  maxMarks: number;
  obtainedMarks: number;
  marksObtained: number;
  percentage: number;
  grade?: string;
  isPublished: boolean;
  examDate?: string;
  createdAt: string;
}

// Navigation
export interface NavItem {
  label: string;
  icon: React.ReactNode;
  path: string;
  roles?: UserRole[];
  children?: NavItem[];
}

// Theme
export type Theme = 'light' | 'dark';