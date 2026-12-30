import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function StudentLayout() {
  const tabClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
      isActive
        ? 'bg-indigo-700 text-white'
        : 'text-indigo-100 hover:bg-indigo-500'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="bg-indigo-600 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">
            Student Portal &mdash; Placement Compass
          </span>
          <div className="flex items-center gap-2">
            <NavLink to="/student/dashboard" className={tabClass}>
              Dashboard
            </NavLink>
            <NavLink to="/student/profile" className={tabClass}>
              Placement Profile
            </NavLink>
            <NavLink to="/student/academic-records" className={tabClass}>
              Academic Records
            </NavLink>
          </div>
        </div>
      </div>
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}

export default StudentLayout;
