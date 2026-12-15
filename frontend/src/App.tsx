import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './components/ui/Toast';
import { MainLayout } from './components/layout/MainLayout';
import { ProtectedRoute, AdminRoute, FacultyRoute, StudentRoute, GuestRoute } from './components/layout/ProtectedRoute';

// Auth Pages
import { LoginPage } from './pages/auth/LoginPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';

// Admin Pages
import { DashboardPage as AdminDashboardPage } from './pages/admin/DashboardPage';
import { RegisterStudentPage } from './pages/admin/RegisterStudentPage';
import { RegisterFacultyPage } from './pages/admin/RegisterFacultyPage';
import { ManageStudentsPage } from './pages/admin/ManageStudentsPage';
import { ManageFacultyPage } from './pages/admin/ManageFacultyPage';
import { EditStudentPage } from './pages/admin/EditStudentPage';
import { EditFacultyPage } from './pages/admin/EditFacultyPage';
import { ManageCoursesPage } from './pages/admin/ManageCoursesPage';
import { AssignFacultyPage } from './pages/admin/AssignFacultyPage';
import { ManageMarksPage } from './pages/admin/ManageMarksPage';
import { AttendanceReportsPage } from './pages/admin/AttendanceReportsPage';
import { MarksReportsPage } from './pages/admin/MarksReportsPage';

// Faculty Pages
import { DashboardPage as FacultyDashboardPage } from './pages/faculty/DashboardPage';
import { MyClassesPage } from './pages/faculty/MyClassesPage';
import { MySubjectsPage } from './pages/faculty/MySubjectsPage';
import { StudentListPage } from './pages/faculty/StudentListPage';
import { MarkAttendancePage } from './pages/faculty/MarkAttendancePage';
import { AttendanceHistoryPage } from './pages/faculty/AttendanceHistoryPage';
import { EnterMarksPage } from './pages/faculty/EnterMarksPage';
import { MarksHistoryPage } from './pages/faculty/MarksHistoryPage';

// Student Pages
import { DashboardPage as StudentDashboardPage } from './pages/student/DashboardPage';
import { ProfilePage } from './pages/student/ProfilePage';
import { ClassSubjectsPage } from './pages/student/ClassSubjectsPage';
import { FacultyPage } from './pages/student/FacultyPage';
import { AttendancePage } from './pages/student/AttendancePage';
import { MarksPage } from './pages/student/MarksPage';
import { AcademicHistoryPage } from './pages/student/AcademicHistoryPage';
import { AcademicAssistantPage } from './pages/student/AcademicAssistantPage';

import './index.css';

function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/login" element={<GuestRoute><LoginPage /></GuestRoute>} />
            <Route path="/forgot-password" element={<GuestRoute><ForgotPasswordPage /></GuestRoute>} />

            {/* Admin Routes */}
            <Route
              path="/admin/*"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<AdminRoute><AdminDashboardPage /></AdminRoute>} />
              <Route path="register-student" element={<AdminRoute><RegisterStudentPage /></AdminRoute>} />
              <Route path="register-faculty" element={<AdminRoute><RegisterFacultyPage /></AdminRoute>} />
              <Route path="manage-students" element={<AdminRoute><ManageStudentsPage /></AdminRoute>} />
              <Route path="manage-faculty" element={<AdminRoute><ManageFacultyPage /></AdminRoute>} />
              <Route path="students/:id/edit" element={<AdminRoute><EditStudentPage /></AdminRoute>} />
              <Route path="faculty/:id/edit" element={<AdminRoute><EditFacultyPage /></AdminRoute>} />
              <Route path="departments-courses" element={<AdminRoute><ManageCoursesPage /></AdminRoute>} />
              <Route path="assign-faculty" element={<AdminRoute><AssignFacultyPage /></AdminRoute>} />
              <Route path="manage-marks" element={<AdminRoute><ManageMarksPage /></AdminRoute>} />
              <Route path="attendance-reports" element={<AdminRoute><AttendanceReportsPage /></AdminRoute>} />
              <Route path="marks-reports" element={<AdminRoute><MarksReportsPage /></AdminRoute>} />
            </Route>

            {/* Faculty Routes */}
            <Route
              path="/faculty/*"
              element={
                <ProtectedRoute allowedRoles={['FACULTY']}>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/faculty/dashboard" replace />} />
              <Route path="dashboard" element={<FacultyRoute><FacultyDashboardPage /></FacultyRoute>} />
              <Route path="my-classes" element={<FacultyRoute><MyClassesPage /></FacultyRoute>} />
              <Route path="my-subjects" element={<FacultyRoute><MySubjectsPage /></FacultyRoute>} />
              <Route path="students" element={<FacultyRoute><StudentListPage /></FacultyRoute>} />
              <Route path="class/:classId/students" element={<FacultyRoute><StudentListPage /></FacultyRoute>} />
              <Route path="mark-attendance" element={<FacultyRoute><MarkAttendancePage /></FacultyRoute>} />
              <Route path="attendance-history" element={<FacultyRoute><AttendanceHistoryPage /></FacultyRoute>} />
              <Route path="enter-marks" element={<FacultyRoute><EnterMarksPage /></FacultyRoute>} />
              <Route path="marks-history" element={<FacultyRoute><MarksHistoryPage /></FacultyRoute>} />
            </Route>

            {/* Student Routes */}
            <Route
              path="/student/*"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <MainLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="/student/dashboard" replace />} />
              <Route path="dashboard" element={<StudentRoute><StudentDashboardPage /></StudentRoute>} />
              <Route path="profile" element={<StudentRoute><ProfilePage /></StudentRoute>} />
              <Route path="class-subjects" element={<StudentRoute><ClassSubjectsPage /></StudentRoute>} />
              <Route path="faculty" element={<StudentRoute><FacultyPage /></StudentRoute>} />
              <Route path="attendance" element={<StudentRoute><AttendancePage /></StudentRoute>} />
              <Route path="marks" element={<StudentRoute><MarksPage /></StudentRoute>} />
              <Route path="academic-history" element={<StudentRoute><AcademicHistoryPage /></StudentRoute>} />
              <Route path="academic-assistant" element={<StudentRoute><AcademicAssistantPage /></StudentRoute>} />
            </Route>

            {/* Default redirect */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;