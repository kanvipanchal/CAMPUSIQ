// Mock API service for development when backend is not ready
// This can be easily replaced with real API calls
import {
  Admin,
  Faculty,
  Student,
  Class,
  Subject,
  Attendance,
  Marks,
  LoginResponse,
  PaginatedResponse,
  ApiResponse,
  QueryParams,
  AttendanceReport,
  MarksReport,
  RegisterStudentRequest,
  RegisterFacultyRequest,
  CreateClassRequest,
  CreateSubjectRequest,
  MarkAttendanceRequest,
  EnterMarksRequest,
  FacultyAssignment,
} from '../types';
import { sleep, generateId, filterArray, sortBy } from '../utils';

// Mock data storage
const mockData = {
  admins: [] as Admin[],
  faculty: [] as Faculty[],
  students: [] as Student[],
  classes: [] as Class[],
  subjects: [] as Subject[],
  attendance: [] as Attendance[],
  marks: [] as Marks[],
  facultyAssignments: [] as FacultyAssignment[],
};

// Initialize with sample data
function initializeMockData() {
  // Sample admin
  mockData.admins.push({
    id: generateId(),
    email: 'admin@campusiq.edu',
    firstName: 'Admin',
    lastName: 'User',
    role: 'ADMIN',
    employeeId: 'EMP001',
    department: 'Administration',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isActive: true,
  });

  // Sample faculty
  const faculty1: Faculty = {
    id: generateId(),
    email: 'faculty1@campusiq.edu',
    firstName: 'Dr. Rajesh',
    lastName: 'Kumar',
    role: 'FACULTY',
    employeeId: 'FAC001',
    department: 'Computer Science',
    designation: 'Professor',
    qualification: 'Ph.D. Computer Science',
    experience: 15,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isActive: true,
  };

  const faculty2: Faculty = {
    id: generateId(),
    email: 'faculty2@campusiq.edu',
    firstName: 'Prof. Priya',
    lastName: 'Sharma',
    role: 'FACULTY',
    employeeId: 'FAC002',
    department: 'Computer Science',
    designation: 'Associate Professor',
    qualification: 'M.Tech Computer Science',
    experience: 10,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    isActive: true,
  };

  mockData.faculty.push(faculty1, faculty2);

  // Sample classes
  const class1: Class = {
    id: generateId(),
    name: 'B.Tech CSE 3rd Year',
    code: 'CSE301',
    department: 'Computer Science',
    semester: 5,
    academicYear: '2024-25',
    batch: '2022-26',
    facultyId: faculty1.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const class2: Class = {
    id: generateId(),
    name: 'B.Tech CSE 2nd Year',
    code: 'CSE201',
    department: 'Computer Science',
    semester: 3,
    academicYear: '2024-25',
    batch: '2023-27',
    facultyId: faculty2.id,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  mockData.classes.push(class1, class2);

  // Sample subjects
  const subject1: Subject = {
    id: generateId(),
    name: 'Database Management Systems',
    code: 'CS301',
    credits: 4,
    classId: class1.id,
    facultyId: faculty1.id,
    semester: 5,
    academicYear: '2024-25',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const subject2: Subject = {
    id: generateId(),
    name: 'Computer Networks',
    code: 'CS302',
    credits: 4,
    classId: class1.id,
    facultyId: faculty1.id,
    semester: 5,
    academicYear: '2024-25',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const subject3: Subject = {
    id: generateId(),
    name: 'Data Structures',
    code: 'CS201',
    credits: 4,
    classId: class2.id,
    facultyId: faculty2.id,
    semester: 3,
    academicYear: '2024-25',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const subject4: Subject = {
    id: generateId(),
    name: 'Operating Systems',
    code: 'CS202',
    credits: 4,
    classId: class2.id,
    facultyId: faculty2.id,
    semester: 3,
    academicYear: '2024-25',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  mockData.subjects.push(subject1, subject2, subject3, subject4);

  // Sample students
  const students: Student[] = [
    {
      id: generateId(),
      email: 'student1@campusiq.edu',
      firstName: 'Arjun',
      lastName: 'Singh',
      role: 'STUDENT',
      studentId: 'STU001',
      classId: class1.id,
      department: 'Computer Science',
      semester: 5,
      academicYear: '2024-25',
      batch: '2022-26',
      rollNumber: '22CS001',
      parentName: 'Mr. Singh',
      parentPhone: '9876543210',
      bloodGroup: 'O+',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    },
    {
      id: generateId(),
      email: 'student2@campusiq.edu',
      firstName: 'Priya',
      lastName: 'Patel',
      role: 'STUDENT',
      studentId: 'STU002',
      classId: class1.id,
      department: 'Computer Science',
      semester: 5,
      academicYear: '2024-25',
      batch: '2022-26',
      rollNumber: '22CS002',
      parentName: 'Mr. Patel',
      parentPhone: '9876543211',
      bloodGroup: 'A+',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    },
    {
      id: generateId(),
      email: 'student3@campusiq.edu',
      firstName: 'Rohit',
      lastName: 'Sharma',
      role: 'STUDENT',
      studentId: 'STU003',
      classId: class1.id,
      department: 'Computer Science',
      semester: 5,
      academicYear: '2024-25',
      batch: '2022-26',
      rollNumber: '22CS003',
      parentName: 'Mr. Sharma',
      parentPhone: '9876543212',
      bloodGroup: 'B+',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    },
    {
      id: generateId(),
      email: 'student4@campusiq.edu',
      firstName: 'Anjali',
      lastName: 'Gupta',
      role: 'STUDENT',
      studentId: 'STU004',
      classId: class2.id,
      department: 'Computer Science',
      semester: 3,
      academicYear: '2024-25',
      batch: '2023-27',
      rollNumber: '23CS001',
      parentName: 'Mr. Gupta',
      parentPhone: '9876543213',
      bloodGroup: 'AB+',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    },
    {
      id: generateId(),
      email: 'student5@campusiq.edu',
      firstName: 'Vikram',
      lastName: 'Reddy',
      role: 'STUDENT',
      studentId: 'STU005',
      classId: class2.id,
      department: 'Computer Science',
      semester: 3,
      academicYear: '2024-25',
      batch: '2023-27',
      rollNumber: '23CS002',
      parentName: 'Mr. Reddy',
      parentPhone: '9876543214',
      bloodGroup: 'O-',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    },
  ];

  mockData.students.push(...students);

  // Generate sample attendance
  const statuses: Attendance['status'][] = ['PRESENT', 'PRESENT', 'PRESENT', 'ABSENT', 'LATE'];
  const today = new Date();

  students.forEach(student => {
    const studentSubjects = mockData.subjects.filter(s => s.classId === student.classId);
    studentSubjects.forEach(subject => {
      for (let i = 0; i < 30; i++) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        // Skip weekends
        if (date.getDay() === 0 || date.getDay() === 6) continue;

        mockData.attendance.push({
          id: generateId(),
          studentId: student.id,
          subjectId: subject.id,
          classId: student.classId,
          date: date.toISOString().split('T')[0],
          status: statuses[Math.floor(Math.random() * statuses.length)],
          markedBy: subject.facultyId || faculty1.id,
          createdAt: date.toISOString(),
          updatedAt: date.toISOString(),
        });
      }
    });
  });

  // Generate sample marks
  const examTypes: Marks['examType'][] = ['MIDTERM', 'FINAL', 'QUIZ', 'ASSIGNMENT'];

  students.forEach(student => {
    const studentSubjects = mockData.subjects.filter(s => s.classId === student.classId);
    studentSubjects.forEach(subject => {
      examTypes.forEach(examType => {
        const maxMarks = examType === 'MIDTERM' || examType === 'FINAL' ? 100 :
                        examType === 'QUIZ' ? 20 : 50;
        const obtainedMarks = Math.floor(Math.random() * (maxMarks * 0.4)) + Math.floor(maxMarks * 0.6);

        mockData.marks.push({
          id: generateId(),
          studentId: student.id,
          subjectId: subject.id,
          classId: student.classId,
          examType,
          maxMarks,
          obtainedMarks,
          grade: '',
          isPublished: Math.random() > 0.3,
          publishedAt: Math.random() > 0.3 ? new Date().toISOString() : undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      });
    });
  });

  // Calculate grades for marks
  mockData.marks.forEach(mark => {
    const percentage = (mark.obtainedMarks / mark.maxMarks) * 100;
    if (percentage >= 90) mark.grade = 'A+';
    else if (percentage >= 80) mark.grade = 'A';
    else if (percentage >= 70) mark.grade = 'B+';
    else if (percentage >= 60) mark.grade = 'B';
    else if (percentage >= 50) mark.grade = 'C';
    else if (percentage >= 40) mark.grade = 'D';
    else mark.grade = 'F';
  });
}

// Initialize on load
initializeMockData();

// Helper to create paginated response
function createPaginatedResponse<T>(data: T[], params?: QueryParams): PaginatedResponse<T> {
  const page = params?.page || 1;
  const limit = params?.limit || 10;
  const start = (page - 1) * limit;
  const end = start + limit;

  let filtered = data;

  if (params?.search) {
    const search = params.search.toLowerCase();
    filtered = data.filter(item =>
      JSON.stringify(item).toLowerCase().includes(search)
    );
  }

  if (params?.filters) {
    filtered = filterArray(filtered, params.filters);
  }

  if (params?.sortBy) {
    filtered = sortBy(filtered, params.sortBy, params.sortOrder);
  }

  return {
    data: filtered.slice(start, end),
    total: filtered.length,
    page,
    limit,
    totalPages: Math.ceil(filtered.length / limit),
  };
}

// Mock API functions
export const mockApi = {
  // Auth
  async login(email: string, password: string): Promise<ApiResponse<LoginResponse>> {
    await sleep(500);

    // Check admin
    const admin = mockData.admins.find(a => a.email === email);
    if (admin && password === 'admin123') {
      return {
        success: true,
        data: {
          user: admin,
          token: 'mock-jwt-token-' + generateId(),
          refreshToken: 'mock-refresh-token-' + generateId(),
        },
      };
    }

    // Check faculty
    const faculty = mockData.faculty.find(f => f.email === email);
    if (faculty && password === 'faculty123') {
      return {
        success: true,
        data: {
          user: faculty,
          token: 'mock-jwt-token-' + generateId(),
          refreshToken: 'mock-refresh-token-' + generateId(),
        },
      };
    }

    // Check student
    const student = mockData.students.find(s => s.email === email);
    if (student && password === 'student123') {
      return {
        success: true,
        data: {
          user: student,
          token: 'mock-jwt-token-' + generateId(),
          refreshToken: 'mock-refresh-token-' + generateId(),
        },
      };
    }

    return {
      success: false,
      message: 'Invalid credentials',
    };
  },

  async getProfile(userId: string, role: string): Promise<ApiResponse<Admin | Faculty | Student>> {
    await sleep(200);

    let user: Admin | Faculty | Student | undefined;

    switch (role) {
      case 'ADMIN':
        user = mockData.admins.find(a => a.id === userId);
        break;
      case 'FACULTY':
        user = mockData.faculty.find(f => f.id === userId);
        break;
      case 'STUDENT':
        user = mockData.students.find(s => s.id === userId);
        break;
    }

    if (!user) {
      return { success: false, message: 'User not found' };
    }

    return { success: true, data: user };
  },

  // Admin APIs
  async getAdminStats(): Promise<ApiResponse<{ totalStudents: number; totalFaculty: number; totalClasses: number; totalSubjects: number }>> {
    await sleep(300);
    return {
      success: true,
      data: {
        totalStudents: mockData.students.length,
        totalFaculty: mockData.faculty.length,
        totalClasses: mockData.classes.length,
        totalSubjects: mockData.subjects.length,
      },
    };
  },

  async getStudents(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Student>>> {
    await sleep(300);
    return { success: true, data: createPaginatedResponse(mockData.students, params) };
  },

  async getStudent(id: string): Promise<ApiResponse<Student>> {
    await sleep(200);
    const student = mockData.students.find(s => s.id === id);
    if (!student) return { success: false, message: 'Student not found' };
    return { success: true, data: student };
  },

  async registerStudent(data: RegisterStudentRequest): Promise<ApiResponse<Student>> {
    await sleep(500);
    const student: Student = {
      id: generateId(),
      ...data,
      role: 'STUDENT',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    };
    mockData.students.push(student);
    return { success: true, data: student };
  },

  async updateStudent(id: string, data: Partial<RegisterStudentRequest>): Promise<ApiResponse<Student>> {
    await sleep(300);
    const index = mockData.students.findIndex(s => s.id === id);
    if (index === -1) return { success: false, message: 'Student not found' };
    mockData.students[index] = { ...mockData.students[index], ...data, updatedAt: new Date().toISOString() };
    return { success: true, data: mockData.students[index] };
  },

  async deleteStudent(id: string): Promise<ApiResponse<void>> {
    await sleep(300);
    const index = mockData.students.findIndex(s => s.id === id);
    if (index === -1) return { success: false, message: 'Student not found' };
    mockData.students.splice(index, 1);
    return { success: true };
  },

  async getFaculty(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Faculty>>> {
    await sleep(300);
    return { success: true, data: createPaginatedResponse(mockData.faculty, params) };
  },

  async getFacultyMember(id: string): Promise<ApiResponse<Faculty>> {
    await sleep(200);
    const faculty = mockData.faculty.find(f => f.id === id);
    if (!faculty) return { success: false, message: 'Faculty not found' };
    return { success: true, data: faculty };
  },

  async registerFaculty(data: RegisterFacultyRequest): Promise<ApiResponse<Faculty>> {
    await sleep(500);
    const { classIds, subjectIds, dateOfJoining, salary, panNumber, aadharNumber, bankAccountNumber, ifscCode, bloodGroup, emergencyContact, ...facultyData } = data;
    const faculty: Faculty = {
      id: generateId(),
      ...facultyData,
      role: 'FACULTY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      isActive: true,
    };
    mockData.faculty.push(faculty);
    return { success: true, data: faculty };
  },

  async updateFaculty(id: string, data: Partial<RegisterFacultyRequest>): Promise<ApiResponse<Faculty>> {
    await sleep(300);
    const index = mockData.faculty.findIndex(f => f.id === id);
    if (index === -1) return { success: false, message: 'Faculty not found' };
    mockData.faculty[index] = { ...mockData.faculty[index], ...data, updatedAt: new Date().toISOString() };
    return { success: true, data: mockData.faculty[index] };
  },

  async deleteFaculty(id: string): Promise<ApiResponse<void>> {
    await sleep(300);
    const index = mockData.faculty.findIndex(f => f.id === id);
    if (index === -1) return { success: false, message: 'Faculty not found' };
    mockData.faculty.splice(index, 1);
    return { success: true };
  },

  async getClasses(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Class>>> {
    await sleep(300);
    return { success: true, data: createPaginatedResponse(mockData.classes, params) };
  },

  async getClass(id: string): Promise<ApiResponse<Class>> {
    await sleep(200);
    const cls = mockData.classes.find(c => c.id === id);
    if (!cls) return { success: false, message: 'Class not found' };
    return { success: true, data: cls };
  },

  async createClass(data: CreateClassRequest): Promise<ApiResponse<Class>> {
    await sleep(500);
    const cls: Class = {
      id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockData.classes.push(cls);
    return { success: true, data: cls };
  },

  async updateClass(id: string, data: Partial<CreateClassRequest>): Promise<ApiResponse<Class>> {
    await sleep(300);
    const index = mockData.classes.findIndex(c => c.id === id);
    if (index === -1) return { success: false, message: 'Class not found' };
    mockData.classes[index] = { ...mockData.classes[index], ...data, updatedAt: new Date().toISOString() };
    return { success: true, data: mockData.classes[index] };
  },

  async deleteClass(id: string): Promise<ApiResponse<void>> {
    await sleep(300);
    const index = mockData.classes.findIndex(c => c.id === id);
    if (index === -1) return { success: false, message: 'Class not found' };
    mockData.classes.splice(index, 1);
    return { success: true };
  },

  async getSubjects(params?: QueryParams): Promise<ApiResponse<PaginatedResponse<Subject>>> {
    await sleep(300);
    return { success: true, data: createPaginatedResponse(mockData.subjects, params) };
  },

  async getSubject(id: string): Promise<ApiResponse<Subject>> {
    await sleep(200);
    const subject = mockData.subjects.find(s => s.id === id);
    if (!subject) return { success: false, message: 'Subject not found' };
    return { success: true, data: subject };
  },

  async createSubject(data: CreateSubjectRequest): Promise<ApiResponse<Subject>> {
    await sleep(500);
    const subject: Subject = {
      id: generateId(),
      ...data,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockData.subjects.push(subject);
    return { success: true, data: subject };
  },

  async updateSubject(id: string, data: Partial<CreateSubjectRequest>): Promise<ApiResponse<Subject>> {
    await sleep(300);
    const index = mockData.subjects.findIndex(s => s.id === id);
    if (index === -1) return { success: false, message: 'Subject not found' };
    mockData.subjects[index] = { ...mockData.subjects[index], ...data, updatedAt: new Date().toISOString() };
    return { success: true, data: mockData.subjects[index] };
  },

  async deleteSubject(id: string): Promise<ApiResponse<void>> {
    await sleep(300);
    const index = mockData.subjects.findIndex(s => s.id === id);
    if (index === -1) return { success: false, message: 'Subject not found' };
    mockData.subjects.splice(index, 1);
    return { success: true };
  },

  async assignFacultyToClass(facultyId: string, classId: string, subjectIds: string[]): Promise<ApiResponse<void>> {
    await sleep(300);
    const faculty = mockData.faculty.find(f => f.id === facultyId);
    const cls = mockData.classes.find(c => c.id === classId);
    if (!faculty || !cls) return { success: false, message: 'Faculty or class not found' };

    cls.facultyId = facultyId;
    subjectIds.forEach(subjectId => {
      const subject = mockData.subjects.find(s => s.id === subjectId);
      if (subject) subject.facultyId = facultyId;
    });

    return { success: true };
  },

  async getMarks(params?: QueryParams & { studentId?: string; subjectId?: string; classId?: string; examType?: string }): Promise<ApiResponse<PaginatedResponse<Marks>>> {
    await sleep(300);
    let filtered = mockData.marks;

    if (params?.studentId) filtered = filtered.filter(m => m.studentId === params.studentId);
    if (params?.subjectId) filtered = filtered.filter(m => m.subjectId === params.subjectId);
    if (params?.classId) filtered = filtered.filter(m => m.classId === params.classId);
    if (params?.examType) filtered = filtered.filter(m => m.examType === params.examType);

    return { success: true, data: createPaginatedResponse(filtered, params) };
  },

  async addMarks(data: EnterMarksRequest): Promise<ApiResponse<Marks[]>> {
    await sleep(500);
    const newMarks: Marks[] = data.records.map(record => ({
      id: generateId(),
      studentId: record.studentId,
      subjectId: data.subjectId,
      classId: data.classId,
      examType: data.examType,
      maxMarks: data.maxMarks,
      obtainedMarks: record.obtainedMarks,
      grade: '',
      isPublished: false,
      remarks: record.remarks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    newMarks.forEach(mark => {
      const percentage = (mark.obtainedMarks / mark.maxMarks) * 100;
      if (percentage >= 90) mark.grade = 'A+';
      else if (percentage >= 80) mark.grade = 'A';
      else if (percentage >= 70) mark.grade = 'B+';
      else if (percentage >= 60) mark.grade = 'B';
      else if (percentage >= 50) mark.grade = 'C';
      else if (percentage >= 40) mark.grade = 'D';
      else mark.grade = 'F';
    });

    mockData.marks.push(...newMarks);
    return { success: true, data: newMarks };
  },

  async updateMarks(id: string, data: Partial<EnterMarksRequest>): Promise<ApiResponse<Marks>> {
    await sleep(300);
    const index = mockData.marks.findIndex(m => m.id === id);
    if (index === -1) return { success: false, message: 'Marks not found' };

    if (data.records && data.records.length > 0) {
      mockData.marks[index].obtainedMarks = data.records[0].obtainedMarks;
      mockData.marks[index].remarks = data.records[0].remarks;
      mockData.marks[index].updatedAt = new Date().toISOString();

      const percentage = (mockData.marks[index].obtainedMarks / mockData.marks[index].maxMarks) * 100;
      if (percentage >= 90) mockData.marks[index].grade = 'A+';
      else if (percentage >= 80) mockData.marks[index].grade = 'A';
      else if (percentage >= 70) mockData.marks[index].grade = 'B+';
      else if (percentage >= 60) mockData.marks[index].grade = 'B';
      else if (percentage >= 50) mockData.marks[index].grade = 'C';
      else if (percentage >= 40) mockData.marks[index].grade = 'D';
      else mockData.marks[index].grade = 'F';
    }

    return { success: true, data: mockData.marks[index] };
  },

  async publishMarks(ids: string[]): Promise<ApiResponse<void>> {
    await sleep(300);
    ids.forEach(id => {
      const index = mockData.marks.findIndex(m => m.id === id);
      if (index !== -1) {
        mockData.marks[index].isPublished = true;
        mockData.marks[index].publishedAt = new Date().toISOString();
      }
    });
    return { success: true };
  },

  async getAttendanceReport(params: { studentId?: string; classId?: string; subjectId?: string; startDate?: string; endDate?: string }): Promise<ApiResponse<AttendanceReport[]>> {
    await sleep(300);
    let filtered = mockData.attendance;

    if (params.studentId) filtered = filtered.filter(a => a.studentId === params.studentId);
    if (params.classId) filtered = filtered.filter(a => a.classId === params.classId);
    if (params.subjectId) filtered = filtered.filter(a => a.subjectId === params.subjectId);
    if (params.startDate) filtered = filtered.filter(a => a.date >= params.startDate!);
    if (params.endDate) filtered = filtered.filter(a => a.date <= params.endDate!);

    // Group by student and subject
    const grouped = new Map<string, Attendance[]>();
    filtered.forEach(a => {
      const key = `${a.studentId}-${a.subjectId}`;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key)!.push(a);
    });

    const reports: AttendanceReport[] = [];
    grouped.forEach((records, key) => {
      const [studentId, subjectId] = key.split('-');
      const student = mockData.students.find(s => s.id === studentId);
      const subject = mockData.subjects.find(s => s.id === subjectId);

      if (student && subject) {
        const totalClasses = records.length;
        const attendedClasses = records.filter(r => r.status === 'PRESENT' || r.status === 'LATE').length;
        const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

        reports.push({
          studentId,
          student,
          subjectId,
          subject,
          totalClasses,
          attendedClasses,
          percentage,
          records,
        });
      }
    });

    return { success: true, data: reports };
  },

  async getMarksReport(params: { studentId?: string; classId?: string; subjectId?: string; examType?: string }): Promise<ApiResponse<MarksReport[]>> {
    await sleep(300);
    let filtered = mockData.marks;

    if (params.studentId) filtered = filtered.filter(m => m.studentId === params.studentId);
    if (params.classId) filtered = filtered.filter(m => m.classId === params.classId);
    if (params.subjectId) filtered = filtered.filter(m => m.subjectId === params.subjectId);
    if (params.examType) filtered = filtered.filter(m => m.examType === params.examType);

    const reports: MarksReport[] = filtered.map(mark => {
      const student = mockData.students.find(s => s.id === mark.studentId);
      const subject = mockData.subjects.find(s => s.id === mark.subjectId);
      const percentage = Math.round((mark.obtainedMarks / mark.maxMarks) * 100);

      return {
        studentId: mark.studentId,
        student: student!,
        subjectId: mark.subjectId,
        subject: subject!,
        examType: mark.examType,
        maxMarks: mark.maxMarks,
        obtainedMarks: mark.obtainedMarks,
        percentage,
        grade: mark.grade,
        isPublished: mark.isPublished,
      };
    });

    return { success: true, data: reports };
  },

  // Faculty APIs
  async getFacultyStats(facultyId: string): Promise<ApiResponse<{ myClasses: number; mySubjects: number; totalStudents: number; pendingAttendance: number; pendingMarks: number }>> {
    await sleep(300);
    const myClasses = mockData.classes.filter(c => c.facultyId === facultyId);
    const mySubjects = mockData.subjects.filter(s => s.facultyId === facultyId);
    const myClassIds = myClasses.map(c => c.id);
    const myStudents = mockData.students.filter(s => myClassIds.includes(s.classId));

    // Pending attendance (subjects without attendance for today)
    const today = new Date().toISOString().split('T')[0];
    const pendingAttendance = mySubjects.filter(s =>
      !mockData.attendance.some(a => a.subjectId === s.id && a.date === today)
    ).length;

    // Pending marks (subjects with unpublished marks)
    const pendingMarks = mySubjects.filter(s =>
      mockData.marks.some(m => m.subjectId === s.id && !m.isPublished)
    ).length;

    return {
      success: true,
      data: {
        myClasses: myClasses.length,
        mySubjects: mySubjects.length,
        totalStudents: myStudents.length,
        pendingAttendance,
        pendingMarks,
      },
    };
  },

  async getMyFacultyStats(facultyId: string): Promise<ApiResponse<{ myClasses: number; mySubjects: number; totalStudents: number; pendingAttendance: number; pendingMarks: number }>> {
    await sleep(300);
    const myClasses = mockData.classes.filter(c => c.facultyId === facultyId);
    const mySubjects = mockData.subjects.filter(s => s.facultyId === facultyId);
    const myClassIds = myClasses.map(c => c.id);
    const myStudents = mockData.students.filter(s => myClassIds.includes(s.classId));

    // Pending attendance (subjects without attendance for today)
    const today = new Date().toISOString().split('T')[0];
    const pendingAttendance = mySubjects.filter(s =>
      !mockData.attendance.some(a => a.subjectId === s.id && a.date === today)
    ).length;

    // Pending marks (subjects with unpublished marks)
    const pendingMarks = mySubjects.filter(s =>
      mockData.marks.some(m => m.subjectId === s.id && !m.isPublished)
    ).length;

    return {
      success: true,
      data: {
        myClasses: myClasses.length,
        mySubjects: mySubjects.length,
        totalStudents: myStudents.length,
        pendingAttendance,
        pendingMarks,
      },
    };
  },

  async getMyClasses(facultyId: string): Promise<ApiResponse<Class[]>> {
    await sleep(200);
    const classes = mockData.classes.filter(c => c.facultyId === facultyId);
    return { success: true, data: classes };
  },

  async getClassStudents(classId: string): Promise<ApiResponse<Student[]>> {
    await sleep(200);
    const students = mockData.students.filter(s => s.classId === classId);
    return { success: true, data: students };
  },

  async getMySubjects(facultyId: string): Promise<ApiResponse<Subject[]>> {
    await sleep(200);
    const subjects = mockData.subjects.filter(s => s.facultyId === facultyId);
    return { success: true, data: subjects };
  },

  async getAttendance(params?: { subjectId?: string; classId?: string; date?: string; page?: number; limit?: number }): Promise<ApiResponse<PaginatedResponse<Attendance>>> {
    await sleep(300);
    let filtered = mockData.attendance;

    if (params?.subjectId) filtered = filtered.filter(a => a.subjectId === params.subjectId);
    if (params?.classId) filtered = filtered.filter(a => a.classId === params.classId);
    if (params?.date) filtered = filtered.filter(a => a.date === params.date);

    return { success: true, data: createPaginatedResponse(filtered, params) };
  },

  async markAttendance(data: MarkAttendanceRequest): Promise<ApiResponse<Attendance[]>> {
    await sleep(500);
    const newAttendance: Attendance[] = data.records.map(record => ({
      id: generateId(),
      studentId: record.studentId,
      subjectId: data.subjectId,
      classId: data.classId,
      date: data.date,
      status: record.status,
      markedBy: '', // Will be filled by backend
      remarks: record.remarks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    // Remove existing attendance for same date/subject/student
    newAttendance.forEach(newRec => {
      const index = mockData.attendance.findIndex(a =>
        a.studentId === newRec.studentId &&
        a.subjectId === newRec.subjectId &&
        a.date === newRec.date
      );
      if (index !== -1) {
        mockData.attendance.splice(index, 1);
      }
    });

    mockData.attendance.push(...newAttendance);
    return { success: true, data: newAttendance };
  },

  async getAttendanceHistory(params?: { subjectId?: string; classId?: string; studentId?: string; startDate?: string; endDate?: string; page?: number; limit?: number }): Promise<ApiResponse<PaginatedResponse<Attendance>>> {
    await sleep(300);
    let filtered = mockData.attendance;

    if (params?.subjectId) filtered = filtered.filter(a => a.subjectId === params.subjectId);
    if (params?.classId) filtered = filtered.filter(a => a.classId === params.classId);
    if (params?.studentId) filtered = filtered.filter(a => a.studentId === params.studentId);
    if (params?.startDate) filtered = filtered.filter(a => a.date >= params.startDate!);
    if (params?.endDate) filtered = filtered.filter(a => a.date <= params.endDate!);

    return { success: true, data: createPaginatedResponse(filtered, params) };
  },

  async getMarks(params?: { subjectId?: string; classId?: string; examType?: string; page?: number; limit?: number }): Promise<ApiResponse<PaginatedResponse<Marks>>> {
    await sleep(300);
    let filtered = mockData.marks;

    if (params?.subjectId) filtered = filtered.filter(m => m.subjectId === params.subjectId);
    if (params?.classId) filtered = filtered.filter(m => m.classId === params.classId);
    if (params?.examType) filtered = filtered.filter(m => m.examType === params.examType);

    return { success: true, data: createPaginatedResponse(filtered, params) };
  },

  async enterMarks(data: EnterMarksRequest): Promise<ApiResponse<Marks[]>> {
    await sleep(500);
    const newMarks: Marks[] = data.records.map(record => ({
      id: generateId(),
      studentId: record.studentId,
      subjectId: data.subjectId,
      classId: data.classId,
      examType: data.examType,
      maxMarks: data.maxMarks,
      obtainedMarks: record.obtainedMarks,
      grade: '',
      isPublished: false,
      remarks: record.remarks,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    newMarks.forEach(mark => {
      const percentage = (mark.obtainedMarks / mark.maxMarks) * 100;
      if (percentage >= 90) mark.grade = 'A+';
      else if (percentage >= 80) mark.grade = 'A';
      else if (percentage >= 70) mark.grade = 'B+';
      else if (percentage >= 60) mark.grade = 'B';
      else if (percentage >= 50) mark.grade = 'C';
      else if (percentage >= 40) mark.grade = 'D';
      else mark.grade = 'F';
    });

    mockData.marks.push(...newMarks);
    return { success: true, data: newMarks };
  },

  // Student APIs
  async getStudentStats(studentId: string): Promise<ApiResponse<{ overallAttendance: number; totalSubjects: number; pendingMarks: number; upcomingExams: number }>> {
    await sleep(300);
    const student = mockData.students.find(s => s.id === studentId);
    if (!student) return { success: false, message: 'Student not found' };

    const studentSubjects = mockData.subjects.filter(s => s.classId === student.classId);
    const studentAttendance = mockData.attendance.filter(a => a.studentId === studentId);
    const studentMarks = mockData.marks.filter(m => m.studentId === studentId && m.isPublished);

    // Calculate overall attendance
    const totalClasses = studentAttendance.length;
    const attendedClasses = studentAttendance.filter(a => a.status === 'PRESENT' || a.status === 'LATE').length;
    const overallAttendance = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

    // Pending marks (unpublished)
    const pendingMarks = mockData.marks.filter(m => m.studentId === studentId && !m.isPublished).length;

    return {
      success: true,
      data: {
        overallAttendance,
        totalSubjects: studentSubjects.length,
        pendingMarks,
        upcomingExams: 0, // Would need exam schedule
      },
    };
  },

  async getMyProfile(studentId: string): Promise<ApiResponse<Student>> {
    await sleep(200);
    const student = mockData.students.find(s => s.id === studentId);
    if (!student) return { success: false, message: 'Student not found' };
    return { success: true, data: student };
  },

  async getMyClass(studentId: string): Promise<ApiResponse<Class>> {
    await sleep(200);
    const student = mockData.students.find(s => s.id === studentId);
    if (!student) return { success: false, message: 'Student not found' };
    const cls = mockData.classes.find(c => c.id === student.classId);
    if (!cls) return { success: false, message: 'Class not found' };
    return { success: true, data: cls };
  },

  async getMySubjects(studentId: string): Promise<ApiResponse<Subject[]>> {
    await sleep(200);
    const student = mockData.students.find(s => s.id === studentId);
    if (!student) return { success: false, message: 'Student not found' };
    const subjects = mockData.subjects.filter(s => s.classId === student.classId);
    return { success: true, data: subjects };
  },

  async getMyFaculty(studentId: string): Promise<ApiResponse<Faculty[]>> {
    await sleep(200);
    const student = mockData.students.find(s => s.id === studentId);
    if (!student) return { success: false, message: 'Student not found' };
    const cls = mockData.classes.find(c => c.id === student.classId);
    if (!cls?.facultyId) return { success: true, data: [] };
    const faculty = mockData.faculty.filter(f => f.id === cls.facultyId);
    return { success: true, data: faculty };
  },

  async getMyAttendance(studentId: string, params?: { subjectId?: string; startDate?: string; endDate?: string }): Promise<ApiResponse<AttendanceReport[]>> {
    await sleep(300);
    let filtered = mockData.attendance.filter(a => a.studentId === studentId);

    if (params?.subjectId) filtered = filtered.filter(a => a.subjectId === params.subjectId);
    if (params?.startDate) filtered = filtered.filter(a => a.date >= params.startDate!);
    if (params?.endDate) filtered = filtered.filter(a => a.date <= params.endDate!);

    // Group by subject
    const grouped = new Map<string, Attendance[]>();
    filtered.forEach(a => {
      if (!grouped.has(a.subjectId)) grouped.set(a.subjectId, []);
      grouped.get(a.subjectId)!.push(a);
    });

    const reports: AttendanceReport[] = [];
    grouped.forEach((records, subjectId) => {
      const subject = mockData.subjects.find(s => s.id === subjectId);
      const student = mockData.students.find(s => s.id === studentId);

      if (subject && student) {
        const totalClasses = records.length;
        const attendedClasses = records.filter(r => r.status === 'PRESENT' || r.status === 'LATE').length;
        const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

        reports.push({
          studentId,
          student,
          subjectId,
          subject,
          totalClasses,
          attendedClasses,
          percentage,
          records,
        });
      }
    });

    return { success: true, data: reports };
  },

  async getSubjectAttendance(studentId: string, subjectId: string): Promise<ApiResponse<AttendanceReport>> {
    await sleep(200);
    const records = mockData.attendance.filter(a => a.studentId === studentId && a.subjectId === subjectId);
    const student = mockData.students.find(s => s.id === studentId);
    const subject = mockData.subjects.find(s => s.id === subjectId);

    if (!student || !subject) return { success: false, message: 'Student or subject not found' };

    const totalClasses = records.length;
    const attendedClasses = records.filter(r => r.status === 'PRESENT' || r.status === 'LATE').length;
    const percentage = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

    return {
      success: true,
      data: {
        studentId,
        student,
        subjectId,
        subject,
        totalClasses,
        attendedClasses,
        percentage,
        records,
      },
    };
  },

  async getMyMarks(studentId: string, params?: { subjectId?: string; examType?: string }): Promise<ApiResponse<MarksReport[]>> {
    await sleep(300);
    let filtered = mockData.marks.filter(m => m.studentId === studentId && m.isPublished);

    if (params?.subjectId) filtered = filtered.filter(m => m.subjectId === params.subjectId);
    if (params?.examType) filtered = filtered.filter(m => m.examType === params.examType);

    const reports: MarksReport[] = filtered.map(mark => {
      const student = mockData.students.find(s => s.id === mark.studentId);
      const subject = mockData.subjects.find(s => s.id === mark.subjectId);
      const percentage = Math.round((mark.obtainedMarks / mark.maxMarks) * 100);

      return {
        studentId: mark.studentId,
        student: student!,
        subjectId: mark.subjectId,
        subject: subject!,
        examType: mark.examType,
        maxMarks: mark.maxMarks,
        obtainedMarks: mark.obtainedMarks,
        percentage,
        grade: mark.grade,
        isPublished: mark.isPublished,
      };
    });

    return { success: true, data: reports };
  },

  async forgotPassword(data: { email: string }): Promise<ApiResponse<{ message: string }>> {
    await sleep(300);
    const user = mockData.students.find(s => s.email === data.email) ||
                 mockData.faculty.find(f => f.email === data.email) ||
                 mockData.admins.find(a => a.email === data.email);
    if (!user) return { success: false, message: 'User not found' };
    // In a real system, this would send a reset link via email
    return { success: true, data: { message: 'Password reset link sent to your email' } };
  },

  async resetPassword(data: { token: string; password: string; confirmPassword: string }): Promise<ApiResponse<{ message: string }>> {
    await sleep(300);
    // Validate token and reset password
    const assignment = mockData.facultyAssignments.find(a => a.id === data.token);
    if (assignment) {
      return { success: true, data: { message: 'Password has been reset successfully' } };
    }
    // Check if it's a simple token format
    if (data.token.startsWith('reset-')) {
      return { success: true, data: { message: 'Password has been reset successfully' } };
    }
    return { success: false, message: 'Invalid or expired reset token' };
  },

  async getAcademicHistory(studentId: string): Promise<ApiResponse<{ attendance: AttendanceReport[]; marks: MarksReport[] }>> {
    await sleep(300);
    const attendanceResponse = await this.getMyAttendance(studentId);
    const marksResponse = await this.getMyMarks(studentId);

    return {
      success: true,
      data: {
        attendance: attendanceResponse.data || [],
        marks: marksResponse.data || [],
      },
    };
  },

  // Faculty Assignment APIs
  async getFacultyAssignments(): Promise<ApiResponse<FacultyAssignment[]>> {
    await sleep(300);
    return { success: true, data: mockData.facultyAssignments };
  },

  async assignFaculty(data: Omit<FacultyAssignment, 'id' | 'createdAt' | 'updatedAt'>): Promise<ApiResponse<FacultyAssignment>> {
    await sleep(500);
    const assignment: FacultyAssignment = {
      id: generateId(),
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    mockData.facultyAssignments.push(assignment);
    return { success: true, data: assignment };
  },

  async deleteFacultyAssignment(id: string): Promise<ApiResponse<void>> {
    await sleep(300);
    const index = mockData.facultyAssignments.findIndex(a => a.id === id);
    if (index === -1) return { success: false, message: 'Assignment not found' };
    mockData.facultyAssignments.splice(index, 1);
    return { success: true };
  },
};

export default mockApi;