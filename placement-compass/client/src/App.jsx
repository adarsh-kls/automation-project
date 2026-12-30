import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';
import StudentLayout from './layouts/StudentLayout';
import AdminLayout from './layouts/AdminLayout';
import RecruiterLayout from './layouts/RecruiterLayout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleBasedRoute from './components/RoleBasedRoute';
import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import Login from './pages/auth/Login';
import StudentRegister from './pages/auth/StudentRegister';
import RecruiterRegister from './pages/auth/RecruiterRegister';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import StudentDashboard from './pages/student/StudentDashboard';
import StudentProfile from './pages/student/StudentProfile';
import EditStudentProfile from './pages/student/EditStudentProfile';
import AcademicRecords from './pages/student/AcademicRecords';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageStudents from './pages/admin/ManageStudents';
import StudentDetails from './pages/admin/StudentDetails';
import RecruiterDashboard from './pages/recruiter/RecruiterDashboard';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<MainLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="login" element={<Login />} />
            <Route path="register/student" element={<StudentRegister />} />
            <Route path="register/recruiter" element={<RecruiterRegister />} />
            <Route path="forgot-password" element={<ForgotPassword />} />
            <Route path="reset-password" element={<ResetPassword />} />
          </Route>

          {/* Protected role-based routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<RoleBasedRoute allowedRoles={['student']} />}>
              <Route path="/student" element={<StudentLayout />}>
                <Route path="dashboard" element={<StudentDashboard />} />
                <Route path="profile" element={<StudentProfile />} />
                <Route path="profile/edit" element={<EditStudentProfile />} />
                <Route path="academic-records" element={<AcademicRecords />} />
              </Route>
            </Route>

            <Route element={<RoleBasedRoute allowedRoles={['admin']} />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route path="dashboard" element={<AdminDashboard />} />
                <Route path="students" element={<ManageStudents />} />
                <Route path="students/:id" element={<StudentDetails />} />
              </Route>
            </Route>

            <Route element={<RoleBasedRoute allowedRoles={['recruiter']} />}>
              <Route path="/recruiter" element={<RecruiterLayout />}>
                <Route path="dashboard" element={<RecruiterDashboard />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
