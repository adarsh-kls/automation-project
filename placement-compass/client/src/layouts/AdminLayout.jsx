import { NavLink, Outlet } from 'react-router-dom';
import Navbar from '../components/Navbar';

function AdminLayout() {
  const tabClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
      isActive
        ? 'bg-slate-700 text-white'
        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="bg-slate-900 text-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium">
            Placement Officer Administration Portal &mdash; Placement Compass
          </span>
          <div className="flex items-center gap-2">
            <NavLink to="/admin/dashboard" className={tabClass}>
              Dashboard
            </NavLink>
            <NavLink to="/admin/students" className={tabClass}>
              Manage Students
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

export default AdminLayout;
